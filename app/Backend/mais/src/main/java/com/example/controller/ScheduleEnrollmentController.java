package com.example.controller;

import com.example.entity.*;
import com.example.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;

import java.util.*;
import java.util.stream.Collectors;
import java.util.Objects;
import java.time.LocalDateTime;

@RestController
@RequestMapping("/admin/schedule-enrollment")
public class ScheduleEnrollmentController {

    @Autowired
    private ScheduleEnrollmentRepository scheduleEnrollmentRepository;

    @Autowired
    private ScheduleUnitRepository scheduleUnitRepository;

    @Autowired
    private SubjectRepository subjectRepository;

    @Autowired
    private ProgramRepository programRepository;

    @Autowired
    private FacultyRepository facultyRepository;
    @Autowired
    private UserRepository userRepository;
    private static final Logger logger = LoggerFactory.getLogger(ScheduleEnrollmentController.class);

    /**
     * Get schedule units for a specific year, program, and faculty
     * Admin selects these filters to view available schedule units
     */
    @GetMapping("/units")
        public ResponseEntity<?> getScheduleUnits(
            @RequestParam Integer yearOfStudy,
            @RequestParam UUID programId,
            @RequestParam UUID facultyId,
            @RequestParam(required = false) String semester) {
        
        try {
                if (yearOfStudy == null || programId == null || facultyId == null) {
                    return ResponseEntity.badRequest().body(Map.of("error", "yearOfStudy, programId and facultyId are required"));
                }
                Objects.requireNonNull(programId);
                Objects.requireNonNull(facultyId);
                logger.debug("Fetching schedule units year={}, program={}, faculty={}, semester={}", yearOfStudy, programId, facultyId, semester);

                // Get all subjects for this program/year and optionally filter by semester
                List<Subject> subjects = subjectRepository.findByProgram_ProgramId(programId)
                    .stream()
                    .filter(s -> s != null && s.getYear() == yearOfStudy)
                    .filter(s -> semester == null || semester.equals(s.getSemester()))
                    .collect(Collectors.toList());

            List<Map<String, Object>> unitsList = new ArrayList<>();

            for (Subject subject : subjects) {
                // Get all schedule units for this subject
                List<ScheduleUnit> units = scheduleUnitRepository.findBySubject_SubjectId(subject.getSubjectId());

                for (ScheduleUnit unit : units) {
                    // Get enrolled students count
                    List<ScheduleEnrollment> enrollments = scheduleEnrollmentRepository
                            .findByScheduleUnitScheduleUnitIdAndStatus(unit.getScheduleUnitId(), "enrolled");

                    Map<String, Object> unitInfo = new HashMap<>();
                    unitInfo.put("scheduleUnitId", unit.getScheduleUnitId());
                    unitInfo.put("subjectId", subject.getSubjectId());
                    unitInfo.put("subjectName", subject.getName());
                    unitInfo.put("subjectCode", subject.getCode());
                    unitInfo.put("type", unit.getType());
                    unitInfo.put("dayOfWeek", unit.getDayOfWeek());
                    unitInfo.put("startTime", unit.getStartTime());
                    unitInfo.put("endTime", unit.getEndTime());
                    unitInfo.put("teacherName", unit.getTeacher() != null ? unit.getTeacher().getName() : "N/A");
                    unitInfo.put("roomName", unit.getRoom() != null ? unit.getRoom().getName() : "N/A");
                    unitInfo.put("enrolledCount", enrollments.size());

                    unitsList.add(unitInfo);
                }
            }

            return ResponseEntity.ok(unitsList);
        } catch (Exception e) {
            logger.error("Error fetching schedule units", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * Get students enrolled in a specific schedule unit
     */
    @GetMapping("/unit/{scheduleUnitId}/students")
    public ResponseEntity<?> getEnrolledStudents(@PathVariable UUID scheduleUnitId) {
        try {
            if (scheduleUnitId == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "scheduleUnitId is required"));
            }
            Objects.requireNonNull(scheduleUnitId);
            List<ScheduleEnrollment> enrollments = scheduleEnrollmentRepository
                    .findByScheduleUnitScheduleUnitIdAndStatus(scheduleUnitId, "enrolled");

            List<Map<String, Object>> studentsList = enrollments.stream().map(enrollment -> {
                Student student = enrollment.getStudent();
                Map<String, Object> studentInfo = new HashMap<>();
                studentInfo.put("enrollmentId", enrollment.getEnrollmentId());
                if (student == null) {
                    studentInfo.put("studentId", null);
                    studentInfo.put("studentName", "Unknown");
                    studentInfo.put("studentNumber", null);
                } else {
                    studentInfo.put("studentId", student.getStudentId());
                    studentInfo.put("studentName", student.getName());
                    studentInfo.put("studentNumber", student.getStudentNumber());
                }
                studentInfo.put("enrolledAt", enrollment.getEnrolledAt());
                // include approval metadata
                studentInfo.put("approvedAt", enrollment.getApprovedAt() != null ? enrollment.getApprovedAt().toString() : null);
                studentInfo.put("approvedBy", enrollment.getApprovedBy() != null ? enrollment.getApprovedBy().getUserId() : null);
                studentInfo.put("periodId", enrollment.getPeriod() != null ? enrollment.getPeriod().getPeriodId() : null);
                return studentInfo;
            }).collect(Collectors.toList());

            return ResponseEntity.ok(studentsList);
        } catch (Exception e) {
            logger.error("Error fetching enrolled students", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * Get all faculties
     */
    @GetMapping("/faculties")
    public ResponseEntity<?> getFaculties() {
        try {
            List<Faculty> faculties = facultyRepository.findAll();
            return ResponseEntity.ok(faculties);
        } catch (Exception e) {
            logger.error("Error fetching faculties", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * Get programs for a faculty
     */
    @GetMapping("/programs")
    public ResponseEntity<?> getPrograms(@RequestParam UUID facultyId) {
        try {
            if (facultyId == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "facultyId is required"));
            }
            Objects.requireNonNull(facultyId);
            List<Program> programs = programRepository.findAll()
                    .stream()
                    .filter(p -> p.getFaculty() != null && p.getFaculty().getFacultyId().equals(facultyId))
                    .collect(Collectors.toList());
            return ResponseEntity.ok(programs);
        } catch (Exception e) {
            logger.error("Error fetching programs for faculty {}", facultyId, e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔸 Admin: approve a schedule enrollment by enrollmentId
    // ======================================
    @PatchMapping("/admin/approve/{enrollmentId}")
    public ResponseEntity<?> adminApproveScheduleEnrollment(@PathVariable UUID enrollmentId, Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
                String username = auth.getName();
                User approver = userRepository.findByEmail(username)
                    .or(() -> userRepository.findByUsername(username))
                    .orElseThrow(() -> new IllegalArgumentException("User not found"));

            Optional<ScheduleEnrollment> opt = scheduleEnrollmentRepository.findById(enrollmentId);
            if (opt.isEmpty()) return ResponseEntity.status(404).body(Map.of("error","Enrollment not found"));

            ScheduleEnrollment enrollment = opt.get();
            enrollment.setApprovedBy(approver);
            enrollment.setApprovedAt(LocalDateTime.now());
            scheduleEnrollmentRepository.save(enrollment);

            return ResponseEntity.ok(Map.of("message","Schedule enrollment approved"));
        } catch (Exception e) {
            logger.error("Failed to admin-approve schedule enrollment", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔸 Admin: unapprove a schedule enrollment by enrollmentId
    // ======================================
    @PatchMapping("/admin/unapprove/{enrollmentId}")
    public ResponseEntity<?> adminUnapproveScheduleEnrollment(@PathVariable UUID enrollmentId, Authentication auth) {
        try {
            Optional<ScheduleEnrollment> opt = scheduleEnrollmentRepository.findById(enrollmentId);
            if (opt.isEmpty()) return ResponseEntity.status(404).body(Map.of("error","Enrollment not found"));

            ScheduleEnrollment enrollment = opt.get();
            enrollment.setApprovedBy(null);
            enrollment.setApprovedAt(null);
            scheduleEnrollmentRepository.save(enrollment);

            return ResponseEntity.ok(Map.of("message","Schedule enrollment unapproved"));
        } catch (Exception e) {
            logger.error("Failed to admin-unapprove schedule enrollment", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }
}
