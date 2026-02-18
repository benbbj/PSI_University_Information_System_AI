package com.example.controller;

import com.example.entity.*;
import com.example.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.LocalDateTime;
import java.util.*;
import java.util.Objects;

@RestController
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RequestMapping("/api/schedule-unit-enrollment")
public class ScheduleUnitEnrollmentController {

    @Autowired
    private ScheduleUnitEnrollmentRepository scheduleUnitEnrollmentRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private ScheduleUnitRepository scheduleUnitRepository;

    @Autowired
    private SubjectEnrollmentRequestRepository subjectEnrollmentRequestRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    @Autowired
    private PeriodRepository periodRepository;

    private static final Logger logger = LoggerFactory.getLogger(ScheduleUnitEnrollmentController.class);

    // ======================================
    // 🔹 STUDENT: Enroll in schedule unit
    // ======================================
    @PostMapping("/enroll")
    public ResponseEntity<?> enrollInScheduleUnit(@RequestBody Map<String, Object> payload, Authentication auth) {
        try {
            logger.debug("Enroll request payload: {}", payload);
            if (auth == null || auth.getName() == null) {
                return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            }
            String username = auth.getName();
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student not found"));

            Object suObj = payload.get("scheduleUnitId");
            if (suObj == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "scheduleUnitId is required"));
            }
            UUID scheduleUnitId;
            try {
                scheduleUnitId = UUID.fromString(suObj.toString());
            } catch (IllegalArgumentException ex) {
                return ResponseEntity.badRequest().body(Map.of("error", "Invalid scheduleUnitId"));
            }
            Objects.requireNonNull(scheduleUnitId);
            ScheduleUnit scheduleUnit = scheduleUnitRepository.findById(scheduleUnitId)
                    .orElseThrow(() -> new RuntimeException("Schedule unit not found"));

            // Check if student is enrolled in the subject
            Optional<SubjectEnrollmentRequest> subjectEnrollment = subjectEnrollmentRequestRepository
                    .findByStudent_StudentIdAndSubject_SubjectId(student.getStudentId(), scheduleUnit.getSubject().getSubjectId());

            if (subjectEnrollment.isEmpty() || subjectEnrollment.get().getStatus() != SubjectEnrollmentRequest.RequestStatus.approved) {
                return ResponseEntity.badRequest().body(Map.of("error", "You must be enrolled in the subject first"));
            }

            // Check if already enrolled in this schedule unit
            Optional<ScheduleUnitEnrollment> existing = scheduleUnitEnrollmentRepository
                    .findByStudent_StudentIdAndScheduleUnit_ScheduleUnitId(student.getStudentId(), scheduleUnitId);
            if (existing.isPresent()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Already enrolled in this schedule unit"));
            }

            // Create enrollment
            ScheduleUnitEnrollment enrollment = new ScheduleUnitEnrollment();
            enrollment.setStudent(student);
            enrollment.setScheduleUnit(scheduleUnit);
            enrollment.setEnrolledAt(LocalDateTime.now());
            enrollment.setStatus(ScheduleUnitEnrollment.EnrollmentStatus.active);

            if (payload.get("periodId") != null) {
                try {
                    UUID periodId = UUID.fromString(payload.get("periodId").toString());
                    Objects.requireNonNull(periodId);
                    Period period = periodRepository.findById(periodId).orElse(null);
                    enrollment.setPeriod(period);
                } catch (IllegalArgumentException ex) {
                    return ResponseEntity.badRequest().body(Map.of("error", "Invalid periodId"));
                }
            }

            scheduleUnitEnrollmentRepository.save(enrollment);
            return ResponseEntity.ok(Map.of("message", "Schedule unit enrollment successful", "enrollmentId", enrollment.getEnrollmentId()));
        } catch (Exception e) {
            logger.error("Error enrolling in schedule unit", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 STUDENT: Get my schedule unit enrollments
    // ======================================
    @GetMapping("/my-enrollments")
    public ResponseEntity<?> getMyEnrollments(Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) {
                return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            }
            String username = auth.getName();
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student not found"));

            List<ScheduleUnitEnrollment> enrollments = scheduleUnitEnrollmentRepository
                    .findByStudent_StudentIdOrderByEnrolledAtDesc(student.getStudentId());

            return ResponseEntity.ok(enrollments);
        } catch (Exception e) {
            logger.error("Error fetching my enrollments", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 STUDENT: Get available schedule units for enrolled subjects
    // ======================================
    @GetMapping("/available-schedule-units")
    public ResponseEntity<?> getAvailableScheduleUnits(Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) {
                return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            }
            String username = auth.getName();
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student not found"));

            // Get approved subject enrollments
            List<SubjectEnrollmentRequest> approvedSubjects = subjectEnrollmentRequestRepository
                    .findByStudent_StudentIdOrderByRequestedAtDesc(student.getStudentId());

            List<Map<String, Object>> result = new ArrayList<>();
            for (SubjectEnrollmentRequest req : approvedSubjects) {
                if (req.getStatus() == SubjectEnrollmentRequest.RequestStatus.approved) {
                    Subject subject = req.getSubject();
                    
                    // Get schedule units for this subject
                    List<ScheduleUnit> scheduleUnits = scheduleUnitRepository.findBySubject_SubjectId(subject.getSubjectId());
                    
                    // Check which ones student is already enrolled in
                    List<ScheduleUnitEnrollment> myEnrollments = scheduleUnitEnrollmentRepository
                            .findByStudent_StudentIdOrderByEnrolledAtDesc(student.getStudentId());
                    Set<UUID> enrolledUnitIds = new HashSet<>();
                    for (ScheduleUnitEnrollment e : myEnrollments) {
                        enrolledUnitIds.add(e.getScheduleUnit().getScheduleUnitId());
                    }

                    for (ScheduleUnit unit : scheduleUnits) {
                        Map<String, Object> unitData = new HashMap<>();
                        unitData.put("scheduleUnitId", unit.getScheduleUnitId());
                        unitData.put("type", unit.getType());
                        unitData.put("dayOfWeek", unit.getDayOfWeek());
                        unitData.put("startTime", unit.getStartTime());
                        unitData.put("endTime", unit.getEndTime());
                        unitData.put("room", unit.getRoom() != null ? unit.getRoom().getName() : null);
                        unitData.put("teacher", unit.getTeacher() != null ? unit.getTeacher().getName() : null);
                        unitData.put("subjectName", subject.getName());
                        unitData.put("subjectCode", subject.getCode());
                        unitData.put("enrolled", enrolledUnitIds.contains(unit.getScheduleUnitId()));
                        result.add(unitData);
                    }
                }
            }

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("Error fetching available schedule units", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 STUDENT: Drop schedule unit enrollment
    // ======================================
    @DeleteMapping("/{enrollmentId}")
    public ResponseEntity<?> dropEnrollment(@PathVariable UUID enrollmentId, Authentication auth) {
        try {
            if (enrollmentId == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "enrollmentId is required"));
            }
            Objects.requireNonNull(enrollmentId);
            logger.debug("Drop enrollment {} by user {}", enrollmentId, auth != null ? auth.getName() : "unknown");
            if (auth == null || auth.getName() == null) {
                return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            }
            String username = auth.getName();
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new RuntimeException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student not found"));

            ScheduleUnitEnrollment enrollment = scheduleUnitEnrollmentRepository.findById(enrollmentId)
                    .orElseThrow(() -> new RuntimeException("Enrollment not found"));

            // Verify ownership
            if (!enrollment.getStudent().getStudentId().equals(student.getStudentId())) {
                return ResponseEntity.status(403).body(Map.of("error", "Not authorized"));
            }

            enrollment.setStatus(ScheduleUnitEnrollment.EnrollmentStatus.dropped);
            scheduleUnitEnrollmentRepository.save(enrollment);
            return ResponseEntity.ok(Map.of("message", "Enrollment dropped"));
        } catch (Exception e) {
            logger.error("Error dropping enrollment", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 ADMIN: Get all schedule unit enrollments
    // ======================================
    @GetMapping("/admin/all")
    public ResponseEntity<?> getAllEnrollments() {
        try {
            logger.debug("Fetching all schedule unit enrollments (admin)");
            return ResponseEntity.ok(scheduleUnitEnrollmentRepository.findAll());
        } catch (Exception e) {
            logger.error("Error fetching all enrollments", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }
}
