package com.example.controller;

import com.example.entity.*;
import com.example.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;
import java.util.Objects;
import org.springframework.dao.DataIntegrityViolationException;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RequestMapping("/admin/enrollment-periods")
public class EnrollmentPeriodController {

    @Autowired
    private com.example.repository.EnrollmentRepository enrollmentRepository;

    @Autowired
    private com.example.repository.PeriodRepository periodRepository;

    @Autowired
    private ProgramRepository programRepository;

    @Autowired
    private FacultyRepository facultyRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private YearEnrollmentRepository yearEnrollmentRepository;

    @Autowired
    private StudentRepository studentRepository;

    private static final Logger logger = LoggerFactory.getLogger(EnrollmentPeriodController.class);

    // CREATE enrollment (backed by Period)
    @PostMapping
    public ResponseEntity<?> createEnrollment(@RequestBody Map<String, Object> payload, Authentication auth) {
        try {
            if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing payload"));
            String emailOrUsername = auth.getName();
            User user = userRepository.findByEmail(emailOrUsername)
                    .or(() -> userRepository.findByUsername(emailOrUsername))
                    .orElseThrow(() -> new RuntimeException("User not found"));

            // Find or create Period
            Period period = null;
            if (payload.get("periodId") != null) {
                UUID pid = UUID.fromString(payload.get("periodId").toString());
                period = periodRepository.findById(pid).orElse(null);
            }
            if (period == null) {
                // Create a lightweight period if academicYear & semester provided
                if (payload.get("academicYear") == null || payload.get("semester") == null) {
                    return ResponseEntity.badRequest().body(Map.of("error", "Missing period information"));
                }
                period = new Period();
                period.setAcademicYear((String) payload.get("academicYear"));
                period.setSemester(Period.Semester.valueOf((String) payload.get("semester")));
                period.setName((String) payload.getOrDefault("name", period.getAcademicYear() + " " + period.getSemester().name()));
                period.setInProgress((Boolean) payload.getOrDefault("inProgress", false));
                periodRepository.save(period);
            }

            Enrollment enrollment = new Enrollment();
            enrollment.setName((String) payload.get("name"));
            enrollment.setEnrollmentType(Enrollment.EnrollmentType.valueOf((String) payload.get("enrollmentType")));
            if (payload.get("yearOfStudy") != null)
                enrollment.setYearOfStudy((Integer) payload.get("yearOfStudy"));
            if (payload.get("programId") != null) {
                UUID programId = UUID.fromString(payload.get("programId").toString());
                Program program = programRepository.findById(programId)
                        .orElseThrow(() -> new RuntimeException("Program not found"));
                enrollment.setProgram(program);
            }
            if (payload.get("facultyId") != null) {
                UUID facultyId = UUID.fromString(payload.get("facultyId").toString());
                Faculty faculty = facultyRepository.findById(facultyId)
                        .orElseThrow(() -> new RuntimeException("Faculty not found"));
                enrollment.setFaculty(faculty);
            }
            enrollment.setStartDate(LocalDateTime.parse((String) payload.get("startDate")));
            enrollment.setEndDate(LocalDateTime.parse((String) payload.get("endDate")));
            enrollment.setActive((Boolean) payload.getOrDefault("isActive", false));
            enrollment.setCreatedBy(user);
            enrollment.setCreatedAt(LocalDateTime.now());
            enrollment.setUpdatedAt(LocalDateTime.now());
            enrollment.setPeriod(period);

            // Strict server-side enforcement: at most one active enrollment per period (regardless of type)
            if (enrollment.isActive()) {
                if (enrollment.getPeriod() != null && enrollment.getPeriod().getPeriodId() != null) {
                    List<Enrollment> activeExisting = enrollmentRepository.findByPeriod_PeriodIdAndIsActiveTrueOrderByStartDateDesc(enrollment.getPeriod().getPeriodId());
                    if (activeExisting != null && !activeExisting.isEmpty()) {
                        logger.warn("Rejecting activation for new enrollment in period {} because {} active exist", enrollment.getPeriod().getPeriodId(), activeExisting.size());
                        return ResponseEntity.status(HttpStatus.CONFLICT)
                                .body(Map.of("error", "Cannot activate enrollment: another active enrollment already exists for this period."));
                    }
                } else {
                    // period missing — conservative: disallow activation when any active enrollment exists globally
                    List<Enrollment> activeExisting = enrollmentRepository.findByEnrollmentTypeAndIsActiveTrueOrderByStartDateDesc(enrollment.getEnrollmentType());
                    if (activeExisting != null && !activeExisting.isEmpty()) {
                        logger.warn("Rejecting activation for new enrollment type {} because {} active exist (no period)", enrollment.getEnrollmentType(), activeExisting.size());
                        return ResponseEntity.status(HttpStatus.CONFLICT)
                                .body(Map.of("error", "Cannot activate enrollment: another active enrollment exists."));
                    }
                }
            }

            enrollmentRepository.save(enrollment);
            return ResponseEntity.ok(Map.of("message", "Enrollment created", "enrollmentId", enrollment.getEnrollmentId()));
        } catch (Exception e) {
            logger.error("Failed to create enrollment", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // GET all enrollments (optionally filter by periodId)
    @GetMapping
    public ResponseEntity<?> getAllEnrollments(@RequestParam(value = "periodId", required = false) UUID periodId) {
        try {
            if (periodId != null) {
                List<Enrollment> list = enrollmentRepository.findByPeriod_PeriodId(periodId);
                return ResponseEntity.ok(list);
            }
            return ResponseEntity.ok(enrollmentRepository.findAll());
        } catch (Exception e) {
            logger.error("Failed to get all enrollments", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // GET active enrollments (public for students)
    @GetMapping("/active")
    public ResponseEntity<?> getActiveEnrollments() {
        try {
            List<Enrollment> all = enrollmentRepository.findAll();
            // Debugging: log what we found in DB to diagnose empty result issue
            logger.debug("getActiveEnrollments: totalEnrollments={}", (all != null ? all.size() : 0));
            if (all != null) {
                for (Enrollment e : all) {
                    try {
                        logger.debug("enrollment debug -> id={} name={} isActive={} enrollmentType={} periodId={} periodInProgress={}",
                                e.getEnrollmentId(), e.getName(), e.isActive(), e.getEnrollmentType(),
                                (e.getPeriod() != null ? e.getPeriod().getPeriodId() : null),
                                (e.getPeriod() != null ? e.getPeriod().isInProgress() : null)
                        );
                    } catch (Exception ex) {
                        logger.debug("enrollment debug -> error logging enrollment: {}", ex.getMessage());
                    }
                }
            }
            // Prioritize enrollments whose period is in progress
            Map<java.util.UUID, Enrollment> merged = new LinkedHashMap<>();
            for (Enrollment e : all) {
                if (e.getPeriod() != null && e.getPeriod().isInProgress()) merged.put(e.getEnrollmentId(), e);
            }
            for (Enrollment e : all) {
                if (e.isActive()) merged.putIfAbsent(e.getEnrollmentId(), e);
            }
            List<Enrollment> result = merged.values().stream().toList();
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("Failed to get active enrollments", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // GET by ID
    @GetMapping("/{id}")
    public ResponseEntity<?> getEnrollmentById(@PathVariable UUID id) {
        try {
            if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing id"));
            Enrollment enrollment = enrollmentRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Enrollment not found"));
            return ResponseEntity.ok(enrollment);
        } catch (Exception e) {
            logger.error("Failed to get enrollment by id", e);
            return ResponseEntity.status(404).body(Map.of("error", e.getMessage()));
        }
    }

    // UPDATE enrollment
    @PutMapping("/{id}")
    public ResponseEntity<?> updateEnrollment(@PathVariable UUID id, @RequestBody Map<String, Object> payload) {
        try {
            if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing id"));
            if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing payload"));
            Enrollment enrollment = enrollmentRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Enrollment not found"));

            if (payload.get("name") != null)
                enrollment.setName((String) payload.get("name"));
            if (payload.get("enrollmentType") != null)
                enrollment.setEnrollmentType(Enrollment.EnrollmentType.valueOf((String) payload.get("enrollmentType")));
            if (payload.get("yearOfStudy") != null) {
                Object ys = payload.get("yearOfStudy");
                if (ys instanceof Number) enrollment.setYearOfStudy(((Number) ys).intValue());
                else try { enrollment.setYearOfStudy(Integer.parseInt(ys.toString())); } catch (Exception ignored) {}
            }
            // allow changing program/faculty/period on update
            if (payload.get("programId") != null) {
                try {
                    UUID programId = UUID.fromString(payload.get("programId").toString());
                    Program program = programRepository.findById(programId).orElse(null);
                    enrollment.setProgram(program);
                } catch (Exception ignored) {}
            }
            if (payload.get("facultyId") != null) {
                try {
                    UUID facultyId = UUID.fromString(payload.get("facultyId").toString());
                    Faculty faculty = facultyRepository.findById(facultyId).orElse(null);
                    enrollment.setFaculty(faculty);
                } catch (Exception ignored) {}
            }
            if (payload.get("periodId") != null) {
                try {
                    UUID pid = UUID.fromString(payload.get("periodId").toString());
                    Period p = periodRepository.findById(pid).orElse(null);
                    if (p != null) enrollment.setPeriod(p);
                } catch (Exception ignored) {}
            }
            if (payload.get("startDate") != null) {
                try { enrollment.setStartDate(LocalDateTime.parse((String) payload.get("startDate"))); } catch (Exception ignored) {}
            }
            if (payload.get("endDate") != null) {
                try { enrollment.setEndDate(LocalDateTime.parse((String) payload.get("endDate"))); } catch (Exception ignored) {}
            }
            if (payload.get("isActive") != null) {
                boolean newActive = (Boolean) payload.get("isActive");
                if (newActive && !enrollment.isActive()) {
                    if (enrollment.getPeriod() != null && enrollment.getPeriod().getPeriodId() != null) {
                        List<Enrollment> activeExisting = enrollmentRepository.findByPeriod_PeriodIdAndIsActiveTrueOrderByStartDateDesc(enrollment.getPeriod().getPeriodId());
                        if (activeExisting != null && activeExisting.stream().anyMatch(e -> !Objects.equals(e.getEnrollmentId(), enrollment.getEnrollmentId()))) {
                            logger.warn("Rejecting activation on update for enrollment {} in period {} because other active exist", enrollment.getEnrollmentId(), enrollment.getPeriod().getPeriodId());
                            return ResponseEntity.status(HttpStatus.CONFLICT)
                                    .body(Map.of("error", "Cannot activate enrollment: another active enrollment already exists for this period."));
                        }
                    } else {
                        List<Enrollment> activeExisting = enrollmentRepository.findByEnrollmentTypeAndIsActiveTrueOrderByStartDateDesc(enrollment.getEnrollmentType());
                        if (activeExisting != null && !activeExisting.isEmpty()) {
                            logger.warn("Rejecting activation on update for enrollment {} type {} because {} active exist (no period)", enrollment.getEnrollmentId(), enrollment.getEnrollmentType(), activeExisting.size());
                            return ResponseEntity.status(HttpStatus.CONFLICT)
                                    .body(Map.of("error", "Cannot activate enrollment: another active enrollment exists."));
                        }
                    }
                }
                enrollment.setActive(newActive);
            }
            enrollment.setUpdatedAt(LocalDateTime.now());
            enrollmentRepository.save(enrollment);
            return ResponseEntity.ok(Map.of("message", "Enrollment updated"));
        } catch (Exception e) {
            logger.error("Failed to update enrollment", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // DELETE enrollment
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteEnrollment(@PathVariable UUID id) {
        try {
            if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing id"));
            if (!enrollmentRepository.existsById(id))
                return ResponseEntity.status(404).body(Map.of("error", "Enrollment not found"));

            enrollmentRepository.deleteById(id);
            return ResponseEntity.ok(Map.of("message", "Enrollment deleted"));
        } catch (Exception e) {
            logger.error("Failed to delete enrollment", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // TOGGLE active status
    @PatchMapping("/{id}/toggle-active")
    @org.springframework.transaction.annotation.Transactional
    public ResponseEntity<?> toggleActive(@PathVariable UUID id) {
        try {
            if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing id"));
            Enrollment enrollment = enrollmentRepository.findById(id)
                    .orElseThrow(() -> new RuntimeException("Enrollment not found"));
            boolean newActive = !enrollment.isActive();
            if (newActive) {
                if (enrollment.getPeriod() != null && enrollment.getPeriod().getPeriodId() != null) {
                    List<Enrollment> activeExisting = enrollmentRepository.findByPeriod_PeriodIdAndIsActiveTrueOrderByStartDateDesc(enrollment.getPeriod().getPeriodId());
                    if (activeExisting != null && activeExisting.stream().anyMatch(e -> !Objects.equals(e.getEnrollmentId(), enrollment.getEnrollmentId()))) {
                        logger.warn("Rejecting toggle activation for enrollment {} in period {} because other active exist", enrollment.getEnrollmentId(), enrollment.getPeriod().getPeriodId());
                        return ResponseEntity.status(HttpStatus.CONFLICT)
                                .body(Map.of("error", "Cannot activate enrollment: another active enrollment already exists for this period."));
                    }
                } else {
                    List<Enrollment> activeExisting = enrollmentRepository.findByEnrollmentTypeAndIsActiveTrueOrderByStartDateDesc(enrollment.getEnrollmentType());
                    if (activeExisting != null && activeExisting.stream().anyMatch(e -> !Objects.equals(e.getEnrollmentId(), enrollment.getEnrollmentId()))) {
                        logger.warn("Rejecting toggle activation for enrollment {} type {} because other active exist (no period)", enrollment.getEnrollmentId(), enrollment.getEnrollmentType());
                        return ResponseEntity.status(HttpStatus.CONFLICT)
                                .body(Map.of("error", "Cannot activate enrollment: another active enrollment exists."));
                    }
                }
            }

            enrollment.setActive(newActive);
            enrollment.setUpdatedAt(LocalDateTime.now());
            try {
                Enrollment saved = enrollmentRepository.saveAndFlush(enrollment);
                return ResponseEntity.ok(saved);
            } catch (DataIntegrityViolationException dive) {
                logger.warn("Activation violates unique constraint", dive);
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("error", "Cannot activate enrollment: another active enrollment for the same period and type exists."));
            }
        } catch (Exception e) {
            logger.error("Failed to toggle active status for enrollment", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // =======================================
    // YEAR ENROLLMENT ENDPOINTS
    // =======================================

    /**
     * POST /admin/enrollment-periods/year-enrollment/confirm
     * Student confirms enrollment for next academic year
     */
    @PostMapping("/year-enrollment/confirm")
    public ResponseEntity<?> confirmYearEnrollment(@RequestBody Map<String, Object> payload, Authentication authentication) {
        try {
            if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing payload"));
            String username = authentication.getName();
            User user = userRepository.findByEmail(username)
                    .or(() -> userRepository.findByUsername(username))
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student record not found"));

                    if (payload.get("periodId") == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing periodId"));
                    UUID periodId = UUID.fromString(payload.get("periodId").toString());
                    Objects.requireNonNull(periodId);
                    // Interpret provided id as Enrollment id (new model)
                    Enrollment chosenEnrollment = enrollmentRepository.findById(periodId)
                        .orElseThrow(() -> new RuntimeException("Enrollment not found"));

                if (!chosenEnrollment.isActive() || chosenEnrollment.getEnrollmentType() != Enrollment.EnrollmentType.year) {
                    return ResponseEntity.badRequest().body(Map.of("error", "Invalid or inactive year enrollment"));
                }

            String academicYear = (String) payload.get("academicYear");
            Integer targetYear = (Integer) payload.get("targetYearOfStudy");
            YearEnrollment.Semester targetSemester = YearEnrollment.Semester.valueOf((String) payload.get("targetSemester"));

            // Check if already enrolled
            Optional<YearEnrollment> existing = yearEnrollmentRepository.findExistingEnrollment(
                student.getStudentId(), academicYear, targetYear, targetSemester);
            
            if (existing.isPresent()) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("error", "You have already confirmed enrollment for this academic year"));
            }

            YearEnrollment enrollment = new YearEnrollment();
            enrollment.setStudent(student);
            enrollment.setPeriod(chosenEnrollment.getPeriod());
            enrollment.setAcademicYear(academicYear);
            enrollment.setTargetYearOfStudy(targetYear);
            enrollment.setTargetSemester(targetSemester);
            enrollment.setStatus(YearEnrollment.EnrollmentStatus.confirmed);
            enrollment.setNotes((String) payload.get("notes"));

            YearEnrollment saved = yearEnrollmentRepository.save(enrollment);

            Map<String, Object> response = new HashMap<>();
            response.put("enrollmentId", saved.getEnrollmentId());
            response.put("academicYear", saved.getAcademicYear());
            response.put("targetYearOfStudy", saved.getTargetYearOfStudy());
            response.put("targetSemester", saved.getTargetSemester().name());
            response.put("status", saved.getStatus().name());
            response.put("confirmedAt", saved.getConfirmedAt() != null ? saved.getConfirmedAt().toString() : null);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Failed to confirm year enrollment", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /admin/enrollment-periods/year-enrollment/my-confirmations
     * Get all year enrollment confirmations for current student
     */
    @GetMapping("/year-enrollment/my-confirmations")
    public ResponseEntity<?> getMyYearConfirmations(Authentication authentication) {
        try {
            String username = authentication.getName();
            User user = userRepository.findByEmail(username)
                    .or(() -> userRepository.findByUsername(username))
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student record not found"));

            List<YearEnrollment> enrollments = yearEnrollmentRepository.findByStudent_StudentId(student.getStudentId());

            List<Map<String, Object>> response = enrollments.stream()
                    .map(e -> {
                        Map<String, Object> map = new HashMap<>();
                        map.put("enrollmentId", e.getEnrollmentId());
                        map.put("academicYear", e.getAcademicYear());
                        map.put("targetYearOfStudy", e.getTargetYearOfStudy());
                        map.put("targetSemester", e.getTargetSemester().name());
                        map.put("status", e.getStatus().name());
                        map.put("confirmedAt", e.getConfirmedAt() != null ? e.getConfirmedAt().toString() : null);
                        map.put("notes", e.getNotes());
                        return map;
                    })
                    .collect(Collectors.toList());

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Failed to get my year confirmations", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * DELETE /admin/enrollment-periods/year-enrollment/cancel/{enrollmentId}
     * Cancel year enrollment confirmation
     */
    @DeleteMapping("/year-enrollment/cancel/{enrollmentId}")
    public ResponseEntity<?> cancelYearEnrollment(@PathVariable UUID enrollmentId, Authentication authentication) {
        try {
            if (enrollmentId == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing enrollmentId"));
            String username = authentication.getName();
            User user = userRepository.findByEmail(username)
                    .or(() -> userRepository.findByUsername(username))
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student record not found"));

                Objects.requireNonNull(enrollmentId);
                YearEnrollment enrollment = yearEnrollmentRepository.findById(enrollmentId)
                    .orElseThrow(() -> new RuntimeException("Enrollment not found"));

            if (!enrollment.getStudent().getStudentId().equals(student.getStudentId())) {
                return ResponseEntity.status(HttpStatus.FORBIDDEN)
                        .body(Map.of("error", "You can only cancel your own enrollments"));
            }

            yearEnrollmentRepository.delete(enrollment);
            return ResponseEntity.ok(Map.of("message", "Enrollment cancelled successfully"));
        } catch (Exception e) {
            logger.error("Failed to cancel year enrollment", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /admin/enrollment-periods/{periodId}/year-confirmations
     * Admin: Get all year confirmations for a specific enrollment period
     */
    @GetMapping("/{periodId}/year-confirmations")
    public ResponseEntity<?> getYearConfirmationsForPeriod(@PathVariable UUID periodId) {
        try {
            if (periodId == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing periodId"));
            // periodId refers to Period.periodId
            List<YearEnrollment> enrollments = yearEnrollmentRepository.findByPeriod_PeriodId(periodId);

            List<Map<String, Object>> response = enrollments.stream()
                    .map(e -> {
                        Map<String, Object> map = new HashMap<>();
                        map.put("enrollmentId", e.getEnrollmentId());
                        map.put("studentId", e.getStudent().getStudentId());
                        map.put("studentName", e.getStudent().getName());
                        map.put("studentNumber", e.getStudent().getStudentNumber());
                        map.put("academicYear", e.getAcademicYear());
                        map.put("targetYearOfStudy", e.getTargetYearOfStudy());
                        map.put("targetSemester", e.getTargetSemester().name());
                        map.put("status", e.getStatus().name());
                        map.put("confirmedAt", e.getConfirmedAt() != null ? e.getConfirmedAt().toString() : null);
                        // include admin approval metadata so frontend can render correct actions
                        map.put("approvedBy", e.getApprovedBy() != null ? e.getApprovedBy().getUserId() : null);
                        map.put("approvedAt", e.getApprovedAt() != null ? e.getApprovedAt().toString() : null);
                        map.put("notes", e.getNotes());
                        return map;
                    })
                    .collect(Collectors.toList());

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Failed to get year confirmations for period", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * PATCH /admin/enrollment-periods/year-enrollment/approve/{enrollmentId}
     * Admin: approve (confirm) a student's year enrollment
     */
    @PatchMapping("/year-enrollment/admin-approve/{enrollmentId}")
    public ResponseEntity<?> adminApproveYearEnrollment(@PathVariable UUID enrollmentId, Authentication authentication) {
        try {
            if (enrollmentId == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing enrollmentId"));
            YearEnrollment ye = yearEnrollmentRepository.findById(enrollmentId)
                    .orElseThrow(() -> new RuntimeException("YearEnrollment not found"));
            ye.setStatus(YearEnrollment.EnrollmentStatus.confirmed);
            ye.setConfirmedAt(java.time.LocalDateTime.now());
            // set approved_by if auth present
            if (authentication != null) {
                String username = authentication.getName();
                User admin = userRepository.findByEmail(username).or(() -> userRepository.findByUsername(username)).orElse(null);
                if (admin != null) ye.setApprovedBy(admin);
                ye.setApprovedAt(java.time.LocalDateTime.now());
            }
            YearEnrollment saved = yearEnrollmentRepository.save(ye);

            Map<String, Object> map = new HashMap<>();
            map.put("enrollmentId", saved.getEnrollmentId());
            map.put("studentId", saved.getStudent() != null ? saved.getStudent().getStudentId() : null);
            map.put("studentName", saved.getStudent() != null ? saved.getStudent().getName() : null);
            map.put("studentNumber", saved.getStudent() != null ? saved.getStudent().getStudentNumber() : null);
            map.put("academicYear", saved.getAcademicYear());
            map.put("targetYearOfStudy", saved.getTargetYearOfStudy());
            map.put("targetSemester", saved.getTargetSemester() != null ? saved.getTargetSemester().name() : null);
            map.put("status", saved.getStatus() != null ? saved.getStatus().name() : null);
            map.put("confirmedAt", saved.getConfirmedAt() != null ? saved.getConfirmedAt().toString() : null);
            map.put("approvedBy", saved.getApprovedBy() != null ? saved.getApprovedBy().getUserId() : null);
            map.put("approvedAt", saved.getApprovedAt() != null ? saved.getApprovedAt().toString() : null);
            map.put("notes", saved.getNotes());

            return ResponseEntity.ok(map);
        } catch (Exception e) {
            logger.error("Failed to admin-approve year enrollment", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    @PatchMapping("/year-enrollment/admin-unapprove/{enrollmentId}")
    public ResponseEntity<?> adminUnapproveYearEnrollment(@PathVariable UUID enrollmentId, Authentication authentication) {
        try {
            if (enrollmentId == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing enrollmentId"));
            YearEnrollment ye = yearEnrollmentRepository.findById(enrollmentId)
                    .orElseThrow(() -> new RuntimeException("YearEnrollment not found"));
            // mark as pending and clear admin approval
            ye.setStatus(YearEnrollment.EnrollmentStatus.pending);
            ye.setApprovedBy(null);
            ye.setApprovedAt(null);
            YearEnrollment saved = yearEnrollmentRepository.save(ye);

            Map<String, Object> map = new HashMap<>();
            map.put("enrollmentId", saved.getEnrollmentId());
            map.put("status", saved.getStatus() != null ? saved.getStatus().name() : null);
            map.put("approvedBy", null);
            map.put("approvedAt", null);
            return ResponseEntity.ok(map);
        } catch (Exception e) {
            logger.error("Failed to admin-unapprove year enrollment", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }
}
