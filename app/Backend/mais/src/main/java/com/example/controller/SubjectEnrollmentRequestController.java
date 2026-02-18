package com.example.controller;

import com.example.entity.*;
import java.util.stream.Collectors;
import com.example.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RequestMapping("/api/subject-enrollment-request")
public class SubjectEnrollmentRequestController {

    @Autowired
    private SubjectEnrollmentRequestRepository subjectEnrollmentRequestRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private SubjectRepository subjectRepository;

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    @Autowired
    private PeriodRepository periodRepository;

    @Autowired
    private YearEnrollmentRepository yearEnrollmentRepository;

    // EnrollmentPeriodService removed — controller will use Enrollment/Period repositories directly

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private SubjectStudentRepository subjectStudentRepository;

    private static final Logger logger = LoggerFactory.getLogger(SubjectEnrollmentRequestController.class);

    // ======================================
    // 🔹 STUDENT: Request subject enrollment
    // ======================================
    @PostMapping("/request")
    public ResponseEntity<?> requestSubjectEnrollment(@RequestBody Map<String, Object> payload, Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            if (payload == null || payload.get("subjectId") == null) return ResponseEntity.badRequest().body(Map.of("error", "subjectId is required"));

            String emailOrUsername = auth.getName();
            User user = userRepository.findByEmail(emailOrUsername)
                    .or(() -> userRepository.findByUsername(emailOrUsername))
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student not found"));

            final UUID subjectId;
            try {
                subjectId = UUID.fromString(payload.get("subjectId").toString());
            } catch (IllegalArgumentException ex) {
                return ResponseEntity.badRequest().body(Map.of("error", "Invalid subjectId"));
            }
            Objects.requireNonNull(subjectId);
            Subject subject = subjectRepository.findById(subjectId)
                    .orElseThrow(() -> new RuntimeException("Subject not found"));

            // Check if already enrolled/requested
            Optional<SubjectEnrollmentRequest> existing = subjectEnrollmentRequestRepository
                    .findByStudent_StudentIdAndSubject_SubjectId(student.getStudentId(), subjectId);
            if (existing.isPresent()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Already enrolled or request exists"));
            }

            // Create request (auto-approved per your schema default)
            SubjectEnrollmentRequest request = new SubjectEnrollmentRequest();
            request.setStudent(student);
            request.setSubject(subject);
            request.setStatus(SubjectEnrollmentRequest.RequestStatus.approved); // Auto-approve
            request.setRequestedAt(LocalDateTime.now());
            request.setProcessedAt(LocalDateTime.now());

            // Request may specify a Period id (academic period) via `periodId` or we resolve the active Enrollment window
            Period requestPeriod = null;
            if (payload.get("periodId") != null) {
                try {
                    UUID periodId = UUID.fromString(payload.get("periodId").toString());
                    Objects.requireNonNull(periodId);
                    requestPeriod = periodRepository.findById(periodId).orElse(null);
                    request.setPeriod(requestPeriod);
                    final Period rpFinal = requestPeriod;
                } catch (IllegalArgumentException ex) {
                    return ResponseEntity.badRequest().body(Map.of("error", "Invalid periodId"));
                }
            }

            // Determine active enrollment window (either resolved from provided Period or discovered)
            Enrollment chosenEnrollment = null;
            if (requestPeriod != null) {
                // prefer an Enrollment window attached to the provided Period that is active now
                List<Enrollment> allByType = enrollmentRepository.findByEnrollmentTypeOrderByStartDateDesc(Enrollment.EnrollmentType.subject);
                List<Enrollment> enrollmentsForPeriod = new ArrayList<>();
                if (allByType != null) {
                    for (Enrollment e : allByType) {
                        if (e == null || e.getPeriod() == null) continue;
                        if (Objects.equals(e.getPeriod().getPeriodId(), requestPeriod.getPeriodId())) enrollmentsForPeriod.add(e);
                    }
                }
                if (!enrollmentsForPeriod.isEmpty()) chosenEnrollment = enrollmentsForPeriod.get(0);
            }

            if (chosenEnrollment == null) {
                chosenEnrollment = findActiveEnrollmentForStudent(student, Enrollment.EnrollmentType.subject);
            }

            if (chosenEnrollment == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "No active enrollment window available for the student"));
            }
            // Ensure the chosen enrollment is active/open
            if (!chosenEnrollment.isActive() || chosenEnrollment.getStartDate() == null || chosenEnrollment.getEndDate() == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Enrollment window is not active or not valid"));
            }

            // Debug: log student's year enrollments and chosen period to help debug missing confirmations
            List<com.example.entity.YearEnrollment> allYe = yearEnrollmentRepository.findByStudent_StudentId(student.getStudentId());
            logger.debug("studentId={} allYearEnrollmentsCount={} entries={}", student.getStudentId(), (allYe!=null?allYe.size():0), allYe);

            // Require student to have confirmed year enrollment for the chosen enrollment's Period
            Period chosenPeriod = chosenEnrollment.getPeriod();
            boolean allowedByYear = false;
            if (chosenEnrollment.getYearOfStudy() != null) {
                Optional<com.example.entity.YearEnrollment> yeOpt = yearEnrollmentRepository.findExistingEnrollment(
                        student.getStudentId(), chosenPeriod.getAcademicYear(), chosenEnrollment.getYearOfStudy(),
                        com.example.entity.YearEnrollment.Semester.valueOf(chosenPeriod.getSemester().name())
                );
                if (yeOpt.isPresent() && yeOpt.get().getStatus() == com.example.entity.YearEnrollment.EnrollmentStatus.confirmed) {
                    allowedByYear = true;
                }
            } else {
                List<com.example.entity.YearEnrollment> ylist = yearEnrollmentRepository.findByStudent_StudentId(student.getStudentId());
                for (com.example.entity.YearEnrollment ye : ylist) {
                    if (ye == null) continue;
                    if (Objects.equals(ye.getAcademicYear(), chosenPeriod.getAcademicYear()) && ye.getStatus() == com.example.entity.YearEnrollment.EnrollmentStatus.confirmed) {
                        allowedByYear = true; break;
                    }
                }
            }

            if (!allowedByYear) {
                return ResponseEntity.status(403).body(Map.of("error", "Student has not completed year enrollment (zápis na štúdium) for this enrollment period"));
            }

            subjectEnrollmentRequestRepository.save(request);

            // ✅ Insert into SubjectStudent table (actual enrollment) — tie to the chosen Period
            SubjectStudent enrollment = new SubjectStudent(subject, student, chosenEnrollment.getPeriod());
            Objects.requireNonNull(enrollment);
            subjectStudentRepository.save(enrollment);

            return ResponseEntity.ok(Map.of("message", "Subject enrollment successful", "requestId", request.getRequestId()));
        } catch (Exception e) {
            logger.error("Error requesting subject enrollment", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 STUDENT: Get my subject enrollments
    // ======================================
    @GetMapping("/my-enrollments")
    public ResponseEntity<?> getMyEnrollments(Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
                String username = auth.getName();
                // Accept either email or username (token may carry either)
                User user = userRepository.findByEmail(username)
                    .or(() -> userRepository.findByUsername(username))
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                .orElseThrow(() -> new RuntimeException("Student not found"));

            List<SubjectEnrollmentRequest> enrollments = subjectEnrollmentRequestRepository
                .findByStudent_StudentIdOrderByRequestedAtDesc(student.getStudentId());

            return ResponseEntity.ok(enrollments != null ? enrollments : Collections.emptyList());
        } catch (Exception e) {
            logger.error("Error fetching my enrollment requests", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 STUDENT: Get available subjects for enrollment
    // ======================================
    @GetMapping("/available-subjects")
    public ResponseEntity<?> getAvailableSubjects(Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
            String username = auth.getName();
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student not found"));

            UUID programId = student.getProgram() != null ? student.getProgram().getProgramId() : null;

            // Prefer confirmed YearEnrollment (most recent) to determine target year/semester for subjects
            List<com.example.entity.YearEnrollment> confirmed = yearEnrollmentRepository.findByStudent_StudentId(student.getStudentId()).stream()
                    .filter(ye -> ye != null && ye.getStatus() == com.example.entity.YearEnrollment.EnrollmentStatus.confirmed)
                    .sorted(Comparator.comparing(ye -> ye.getConfirmedAt() != null ? ye.getConfirmedAt() : LocalDateTime.MIN))
                    .collect(Collectors.toList());

            if (confirmed.isEmpty()) {
                return ResponseEntity.status(403).body(Map.of("error", "Student must complete year enrollment (zápis na štúdium) before subject enrollment"));
            }

            com.example.entity.YearEnrollment chosen = confirmed.get(confirmed.size() - 1); // most recent
            Integer year = chosen.getTargetYearOfStudy();
            String semester = chosen.getTargetSemester() != null ? chosen.getTargetSemester().name() : student.getCurrentSemester();

            List<Subject> availableSubjects = subjectRepository.findByProgramProgramIdAndYearAndSemester(
                    programId,
                    year,
                    semester
            );

            // Get already enrolled subjects
            List<SubjectEnrollmentRequest> enrollments = subjectEnrollmentRequestRepository
                    .findByStudent_StudentIdOrderByRequestedAtDesc(student.getStudentId());
            Set<UUID> enrolledSubjectIds = new HashSet<>();
            if (enrollments != null) {
                for (SubjectEnrollmentRequest req : enrollments) {
                    if (req == null || req.getStatus() == null || req.getSubject() == null) continue;
                    if (req.getStatus() == SubjectEnrollmentRequest.RequestStatus.approved) {
                        enrolledSubjectIds.add(req.getSubject().getSubjectId());
                    }
                }
            }

            // Filter out enrolled subjects
            List<Map<String, Object>> result = new ArrayList<>();
            if (availableSubjects != null) {
                for (Subject subject : availableSubjects) {
                    if (subject == null || subject.getSubjectId() == null) continue;
                    if (!enrolledSubjectIds.contains(subject.getSubjectId())) {
                        Map<String, Object> subjectData = new HashMap<>();
                        subjectData.put("subjectId", subject.getSubjectId());
                        subjectData.put("name", subject.getName());
                        subjectData.put("code", subject.getCode());
                        subjectData.put("credits", subject.getCredits());
                        subjectData.put("year", subject.getYear());
                        subjectData.put("semester", subject.getSemester());
                        result.add(subjectData);
                    }
                }
            }

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("Error fetching available subjects for request", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 ADMIN: Get subjects for enrollment period
    // ======================================
    @GetMapping("/admin/period/{periodId}/subjects")
    public ResponseEntity<?> getSubjectsForPeriod(@PathVariable UUID periodId) {
        try {
            if (periodId == null) return ResponseEntity.badRequest().body(Map.of("error","periodId is required"));
            Objects.requireNonNull(periodId);
                Period period = periodRepository.findById(periodId)
                    .orElseThrow(() -> new RuntimeException("Period not found"));

                List<Subject> subjects;
                // Find enrollment windows attached to this Period and derive filtering from them when possible
                List<Enrollment> enrollmentsForPeriod = enrollmentRepository.findByEnrollmentTypeOrderByStartDateDesc(Enrollment.EnrollmentType.subject).stream()
                    .filter(e -> e != null && e.getPeriod() != null && Objects.equals(e.getPeriod().getPeriodId(), period.getPeriodId()))
                    .collect(Collectors.toList());

                // Prefer using an enrollment that specifies program+year, otherwise fallback to program-only, otherwise use Period.semester
                Enrollment best = enrollmentsForPeriod.stream().filter(e -> e.getProgram() != null && e.getYearOfStudy() != null).findFirst()
                        .orElse(enrollmentsForPeriod.stream().filter(e -> e.getProgram() != null).findFirst().orElse(null));

                if (best != null && best.getProgram() != null && best.getYearOfStudy() != null) {
                    subjects = subjectRepository.findByProgramProgramIdAndYearAndSemester(
                            best.getProgram().getProgramId(),
                            best.getYearOfStudy(),
                            period.getSemester() != null ? period.getSemester().toString() : null
                    );
                } else if (best != null && best.getProgram() != null) {
                    subjects = subjectRepository.findByProgram_ProgramId(best.getProgram().getProgramId());
                    if (period.getSemester() != null) {
                        subjects = subjects.stream().filter(s -> period.getSemester().toString().equals(s.getSemester())).collect(Collectors.toList());
                    }
                } else {
                    if (period.getSemester() != null) {
                        subjects = subjectRepository.findAll().stream().filter(s -> period.getSemester().toString().equals(s.getSemester())).collect(Collectors.toList());
                    } else {
                        subjects = subjectRepository.findAll();
                    }
                }

            List<Map<String, Object>> result = new ArrayList<>();
            for (Subject subject : subjects) {
                Map<String, Object> subjectData = new HashMap<>();
                subjectData.put("subjectId", subject.getSubjectId());
                subjectData.put("name", subject.getName());
                subjectData.put("code", subject.getCode());
                subjectData.put("credits", subject.getCredits());
                subjectData.put("year", subject.getYear());
                subjectData.put("semester", subject.getSemester());
                subjectData.put("program", subject.getProgram() != null ? subject.getProgram().getName() : null);
                
                // Count enrolled students
                Long enrolledCount = subjectStudentRepository.countStudentsInSubject(subject.getSubjectId());
                subjectData.put("enrolledCount", enrolledCount);
                
                result.add(subjectData);
            }

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("Error fetching subjects for period (admin)", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 STUDENT: Get subjects for enrollment period (public)
    // ======================================
    @GetMapping("/period/{periodId}/subjects")
    public ResponseEntity<?> getSubjectsForPeriodStudent(@PathVariable UUID periodId) {
        try {
            if (periodId == null) return ResponseEntity.badRequest().body(Map.of("error","periodId is required"));
            Objects.requireNonNull(periodId);
                Period period = periodRepository.findById(periodId)
                    .orElseThrow(() -> new RuntimeException("Period not found"));

            List<Subject> subjects;
            // For student-facing listing: similar logic – derive filters from enrollments attached to the Period
                List<Enrollment> enrollmentsForPeriodStudent = enrollmentRepository.findByEnrollmentTypeOrderByStartDateDesc(Enrollment.EnrollmentType.subject).stream()
                    .filter(e -> e != null && e.getPeriod() != null && Objects.equals(e.getPeriod().getPeriodId(), period.getPeriodId()))
                    .collect(Collectors.toList());
            Enrollment bestStudent = enrollmentsForPeriodStudent.stream().filter(e -> e.getProgram() != null && e.getYearOfStudy() != null).findFirst()
                    .orElse(enrollmentsForPeriodStudent.stream().filter(e -> e.getProgram() != null).findFirst().orElse(null));

            if (bestStudent != null && bestStudent.getProgram() != null && bestStudent.getYearOfStudy() != null && period.getSemester() != null) {
                subjects = subjectRepository.findByProgramProgramIdAndYearAndSemester(
                        bestStudent.getProgram().getProgramId(),
                        bestStudent.getYearOfStudy(),
                        period.getSemester().toString()
                );
            } else if (bestStudent != null && bestStudent.getProgram() != null) {
                subjects = subjectRepository.findByProgram_ProgramId(bestStudent.getProgram().getProgramId());
                if (period.getSemester() != null) subjects = subjects.stream().filter(s -> period.getSemester().toString().equals(s.getSemester())).collect(Collectors.toList());
            } else {
                if (period.getSemester() != null) subjects = subjectRepository.findAll().stream().filter(s -> period.getSemester().toString().equals(s.getSemester())).collect(Collectors.toList());
                else subjects = subjectRepository.findAll();
            }

            List<Map<String, Object>> result = new ArrayList<>();
            for (Subject subject : subjects) {
                Map<String, Object> subjectData = new HashMap<>();
                subjectData.put("subjectId", subject.getSubjectId());
                subjectData.put("name", subject.getName());
                subjectData.put("code", subject.getCode());
                subjectData.put("credits", subject.getCredits());
                subjectData.put("year", subject.getYear());
                subjectData.put("semester", subject.getSemester());
                subjectData.put("program", subject.getProgram() != null ? subject.getProgram().getName() : null);
                
                Long enrolledCount = subjectStudentRepository.countStudentsInSubject(subject.getSubjectId());
                subjectData.put("enrolledCount", enrolledCount);
                
                result.add(subjectData);
            }

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("Error fetching subjects for period (student)", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 STUDENT: Get my subject enrollments for a specific Period
    // Returns SubjectStudent records (joined with Subject info) scoped to the given period
    // ======================================
    @GetMapping("/period/{periodId}/my-enrollments")
    public ResponseEntity<?> getMyEnrollmentsForPeriod(@PathVariable UUID periodId, Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
            if (periodId == null) return ResponseEntity.badRequest().body(Map.of("error","periodId is required"));

            String username = auth.getName();
            User user = userRepository.findByEmail(username)
                    .or(() -> userRepository.findByUsername(username))
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student not found"));

            List<SubjectStudent> enrollments = subjectStudentRepository.findById_StudentId(student.getStudentId());
            List<Map<String, Object>> result = new ArrayList<>();
            if (enrollments != null) {
                for (SubjectStudent ss : enrollments) {
                    if (ss == null || ss.getId() == null) continue;
                    UUID pid = ss.getId().getPeriodId();
                    if (pid == null || !pid.equals(periodId)) continue;
                    // Optionally only return approved enrollments (keep both for now)
                    Map<String, Object> item = new HashMap<>();
                    item.put("subjectId", ss.getSubject() != null ? ss.getSubject().getSubjectId() : null);
                    item.put("name", ss.getSubject() != null ? ss.getSubject().getName() : null);
                    item.put("code", ss.getSubject() != null ? ss.getSubject().getCode() : null);
                    item.put("credits", ss.getSubject() != null ? ss.getSubject().getCredits() : null);
                    item.put("year", ss.getSubject() != null ? ss.getSubject().getYear() : null);
                    item.put("semester", ss.getSubject() != null ? ss.getSubject().getSemester() : null);
                    item.put("periodId", pid);
                    item.put("approvedAt", ss.getApprovedAt() != null ? ss.getApprovedAt().toString() : null);
                    item.put("approvedBy", ss.getApprovedBy() != null ? ss.getApprovedBy().toString() : null);
                    result.add(item);
                }
            }

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("Error fetching my enrollments for period", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 ADMIN: Get all enrollment requests
    // ======================================
    @GetMapping("/admin/all")
    public ResponseEntity<?> getAllRequests() {
        try {
            return ResponseEntity.ok(subjectEnrollmentRequestRepository.findAll());
        } catch (Exception e) {
            logger.error("Error fetching all subject enrollment requests", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 ADMIN: Approve/Reject request (if needed)
    // ======================================
    @PatchMapping("/admin/{requestId}/status")
    public ResponseEntity<?> updateRequestStatus(@PathVariable UUID requestId, @RequestBody Map<String, String> payload, Authentication auth) {
        try {
            if (requestId == null) return ResponseEntity.badRequest().body(Map.of("error","requestId is required"));
            Objects.requireNonNull(requestId);
            SubjectEnrollmentRequest request = subjectEnrollmentRequestRepository.findById(requestId)
                .orElseThrow(() -> new RuntimeException("Request not found"));

            String statusStr = payload != null ? payload.get("status") : null;
            if (statusStr == null) return ResponseEntity.badRequest().body(Map.of("error","status is required"));
            request.setStatus(SubjectEnrollmentRequest.RequestStatus.valueOf(statusStr));
            request.setProcessedAt(LocalDateTime.now());
            subjectEnrollmentRequestRepository.save(request);

            // ✅ If approved, insert into SubjectStudent table (respect request.period if present)
                if (request.getStatus() == SubjectEnrollmentRequest.RequestStatus.approved) {
                    // Determine chosen Period: either provided on request or from active Enrollment window
                    Period chosenPeriod = null;
                    Enrollment chosenEnrollment = null;
                    if (request.getPeriod() != null) {
                        final Period reqP = request.getPeriod();
                        // check there is an active Enrollment attached to this Period
                        Optional<Enrollment> activeForPeriod = enrollmentRepository.findByEnrollmentTypeOrderByStartDateDesc(Enrollment.EnrollmentType.subject).stream()
                                .filter(e -> e != null && e.getPeriod() != null && Objects.equals(e.getPeriod().getPeriodId(), reqP.getPeriodId()) && e.isActive())
                                .findFirst();
                        if (activeForPeriod.isPresent()) {
                            chosenEnrollment = activeForPeriod.get();
                            chosenPeriod = reqP;
                        }
                    }
                    if (chosenEnrollment == null) {
                        chosenEnrollment = findActiveEnrollmentForStudent(request.getStudent(), Enrollment.EnrollmentType.subject);
                        if (chosenEnrollment != null) chosenPeriod = chosenEnrollment.getPeriod();
                    }
                    if (chosenPeriod == null) {
                        return ResponseEntity.badRequest().body(Map.of("error", "No enrollment period available to finalize approval"));
                    }
                    // Ensure approval only adds enrollment into periods that have an active Enrollment window
                    if (chosenEnrollment != null && !chosenEnrollment.isActive()) {
                        return ResponseEntity.badRequest().body(Map.of("error", "Cannot approve: enrollment window is not active"));
                    }
                    SubjectStudent enrollment = new SubjectStudent(request.getSubject(), request.getStudent(), chosenPeriod);
                    // If admin performed the approval, record approver metadata on SubjectStudent
                    if (auth != null && auth.getName() != null) {
                        User approver = userRepository.findByEmail(auth.getName()).or(() -> userRepository.findByUsername(auth.getName())).orElse(null);
                        if (approver != null) {
                            enrollment.setApprovedBy(approver);
                            enrollment.setApprovedAt(LocalDateTime.now());
                        }
                    }
                    Objects.requireNonNull(enrollment);
                    subjectStudentRepository.save(enrollment);
                }

            return ResponseEntity.ok(Map.of("message", "Status updated"));
        } catch (Exception e) {
            logger.error("Error updating request status", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 ADMIN: Get students enrolled in a subject
    // ======================================
    @GetMapping("/admin/subject/{subjectId}/students")
    public ResponseEntity<?> getStudentsForSubject(@PathVariable UUID subjectId, @RequestParam(required = false) UUID periodId) {
        try {
            List<SubjectStudent> subjectStudents = subjectStudentRepository.findById_SubjectId(subjectId);
            
            List<Map<String, Object>> result = new ArrayList<>();
            if (subjectStudents != null) {
                for (SubjectStudent ss : subjectStudents) {
                    if (ss == null || ss.getStudent() == null) continue;
                    // if periodId filter provided, skip other periods
                    if (periodId != null && (ss.getPeriod() == null || !Objects.equals(ss.getPeriod().getPeriodId(), periodId))) continue;
                    Map<String, Object> studentData = new HashMap<>();
                    Student student = ss.getStudent();
                    studentData.put("studentId", student.getStudentId());
                    studentData.put("name", student.getName());
                    studentData.put("studentNumber", student.getStudentNumber());
                    studentData.put("email", student.getUser() != null ? student.getUser().getEmail() : null);
                    studentData.put("currentYear", student.getCurrentYearOfStudy());
                    studentData.put("currentSemester", student.getCurrentSemester());
                    // include approval metadata so admin UI can show approve/unapprove state
                    studentData.put("approvedAt", ss.getApprovedAt() != null ? ss.getApprovedAt().toString() : null);
                    studentData.put("approvedBy", ss.getApprovedBy() != null ? ss.getApprovedBy().getUserId() : null);
                    studentData.put("periodId", ss.getPeriod() != null ? ss.getPeriod().getPeriodId() : null);
                    result.add(studentData);
                }
            }

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("Error fetching students for subject", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 STUDENT: Get my enrolled subjects
    // ======================================
    @GetMapping("/my-subjects")
    public ResponseEntity<?> getMyEnrolledSubjects(Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
            String emailOrUsername = auth.getName();
            User user = userRepository.findByEmail(emailOrUsername)
                    .or(() -> userRepository.findByUsername(emailOrUsername))
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student not found"));

            List<SubjectStudent> enrollments = subjectStudentRepository.findById_StudentId(student.getStudentId());
            
            List<String> subjectIds = new ArrayList<>();
            if (enrollments != null) {
                for (SubjectStudent ss : enrollments) {
                    if (ss == null || ss.getSubject() == null || ss.getSubject().getSubjectId() == null) continue;
                    subjectIds.add(ss.getSubject().getSubjectId().toString());
                }
            }

            return ResponseEntity.ok(Map.of("enrolledSubjectIds", subjectIds));
        } catch (Exception e) {
            logger.error("Error fetching my enrolled subjects", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 STUDENT: Unenroll from subject
    // ======================================
    @DeleteMapping("/unenroll/{subjectId}")
    public ResponseEntity<?> unenrollFromSubject(@PathVariable UUID subjectId, Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
            if (subjectId == null) return ResponseEntity.badRequest().body(Map.of("error","subjectId is required"));
            Objects.requireNonNull(subjectId);
            String emailOrUsername = auth.getName();
            User user = userRepository.findByEmail(emailOrUsername)
                .or(() -> userRepository.findByUsername(emailOrUsername))
                .orElseThrow(() -> new RuntimeException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                .orElseThrow(() -> new RuntimeException("Student not found"));

            // Delete from SubjectStudent
            Enrollment activeEnrollment = findActiveEnrollmentForStudent(student, Enrollment.EnrollmentType.subject);
            if (activeEnrollment == null || activeEnrollment.getPeriod() == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "No active enrollment period found for student"));
            }
            SubjectStudentId id = new SubjectStudentId(subjectId, student.getStudentId(), activeEnrollment.getPeriod().getPeriodId());
            if (!subjectStudentRepository.existsById(id)) {
                return ResponseEntity.badRequest().body(Map.of("error", "Not enrolled in this subject"));
            }
            
            subjectStudentRepository.deleteById(id);

            // Also delete the enrollment request
            Optional<SubjectEnrollmentRequest> request = subjectEnrollmentRequestRepository
                    .findByStudent_StudentIdAndSubject_SubjectId(student.getStudentId(), subjectId);
            request.ifPresent(subjectEnrollmentRequestRepository::delete);

            return ResponseEntity.ok(Map.of("message", "Successfully unenrolled"));
        } catch (Exception e) {
            logger.error("Error unenrolling from subject", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    private Enrollment findActiveEnrollmentForStudent(Student student, Enrollment.EnrollmentType type) {
        if (student == null) return null;
        UUID programId = student.getProgram() != null ? student.getProgram().getProgramId() : null;
        Integer yearOfStudy = student.getCurrentYearOfStudy();
        LocalDateTime now = LocalDateTime.now();

        // 0) Prefer enrollments marked active (in-progress semantics may be stored on Period)
        List<Enrollment> inProgress = enrollmentRepository.findByEnrollmentTypeAndIsActiveTrueOrderByStartDateDesc(type);
        if (inProgress != null && !inProgress.isEmpty()) {
            Enrollment matched = matchEnrollmentByScope(inProgress, programId, yearOfStudy);
            if (matched != null) return matched;
        }

        // 1) Prefer open enrollments for the student
        List<Enrollment> open = enrollmentRepository.findOpenEnrollmentsForStudent(type, programId, yearOfStudy, now);
        if (open != null && !open.isEmpty()) return open.get(0);

        // 2) Fall back to most recent enrollments by type
        List<Enrollment> recent = enrollmentRepository.findByEnrollmentTypeOrderByStartDateDesc(type);
        if (recent == null || recent.isEmpty()) return null;
        return recent.get(0);
    }

    private Enrollment matchEnrollmentByScope(List<Enrollment> list, UUID programId, Integer yearOfStudy) {
        if (list == null || list.isEmpty()) return null;
        return list.stream().filter(Objects::nonNull).filter(e -> {
            boolean progOk = (e.getProgram() == null) || (programId == null) || Objects.equals(e.getProgram().getProgramId(), programId);
            boolean yearOk = (e.getYearOfStudy() == null) || (yearOfStudy == null) || Objects.equals(e.getYearOfStudy(), yearOfStudy);
            return progOk && yearOk;
        }).findFirst().orElse(null);
    }
}
