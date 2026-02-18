package com.example.controller;

import com.example.entity.*;
import com.example.repository.*;
import org.springframework.http.ResponseEntity;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.security.core.Authentication;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.Objects;
import java.time.LocalDateTime;

@RestController
@RequestMapping("/api/subject-enrollment")
public class SubjectEnrollmentController {

    private final SubjectStudentRepository subjectStudentRepository;
    private final SubjectRepository subjectRepository;
    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
        @org.springframework.beans.factory.annotation.Autowired
        private EnrollmentRepository enrollmentRepository;

        @org.springframework.beans.factory.annotation.Autowired
        private PeriodRepository periodRepository;

    public SubjectEnrollmentController(
            SubjectStudentRepository subjectStudentRepository,
            SubjectRepository subjectRepository,
            StudentRepository studentRepository,
            UserRepository userRepository
    ) {
        this.subjectStudentRepository = subjectStudentRepository;
        this.subjectRepository = subjectRepository;
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
    }

        private static final Logger logger = LoggerFactory.getLogger(SubjectEnrollmentController.class);

        private Enrollment findActiveEnrollmentForStudent(Student student, Enrollment.EnrollmentType type) {
                if (student == null) return null;
                UUID programId = student.getProgram() != null ? student.getProgram().getProgramId() : null;
                Integer yearOfStudy = student.getCurrentYearOfStudy();
                LocalDateTime now = LocalDateTime.now();

                // Prefer explicit active windows
                List<Enrollment> inProgress = enrollmentRepository.findByEnrollmentTypeAndIsActiveTrueOrderByStartDateDesc(type);
                if (inProgress != null && !inProgress.isEmpty()) {
                    for (Enrollment e : inProgress) {
                        boolean progOk = (e.getProgram() == null) || (programId == null) || Objects.equals(e.getProgram().getProgramId(), programId);
                        boolean yearOk = (e.getYearOfStudy() == null) || (yearOfStudy == null) || Objects.equals(e.getYearOfStudy(), yearOfStudy);
                        if (progOk && yearOk) return e;
                    }
                }

                // Open enrollments
                List<Enrollment> open = enrollmentRepository.findOpenEnrollmentsForStudent(type, programId, yearOfStudy, now);
                if (open != null && !open.isEmpty()) return open.get(0);

                // Fallback to recent
                List<Enrollment> recent = enrollmentRepository.findByEnrollmentTypeOrderByStartDateDesc(type);
                if (recent != null && !recent.isEmpty()) return recent.get(0);
                return null;
        }

    // ======================================
    // 🔹 GET AVAILABLE SUBJECTS for enrollment
    // ======================================
    @GetMapping("/available-subjects")
    public ResponseEntity<?> getAvailableSubjects(Authentication auth) {
        try {
                        if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
                        String username = auth.getName();
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new IllegalArgumentException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new IllegalArgumentException("Student not found"));

            // Get subjects for student's program, year, and semester
            UUID programId = student.getProgram() != null ? student.getProgram().getProgramId() : null;
            Integer year = student.getCurrentYearOfStudy();
            String semester = student.getCurrentSemester();
            List<Subject> availableSubjects = subjectRepository.findByProgramProgramIdAndYearAndSemester(
                    programId,
                    year,
                    semester
            );

            // Get already enrolled subjects
            List<SubjectStudent> enrollments = subjectStudentRepository.findById_StudentId(student.getStudentId());
            Set<UUID> enrolledSubjectIds = new HashSet<>();
                        for (SubjectStudent ss : enrollments) {
                                if (ss == null || ss.getSubject() == null || ss.getSubject().getSubjectId() == null) continue;
                                enrolledSubjectIds.add(ss.getSubject().getSubjectId());
                        }

            // Filter out already enrolled subjects
            List<Map<String, Object>> result = new ArrayList<>();
            for (Subject subject : availableSubjects) {
                if (!enrolledSubjectIds.contains(subject.getSubjectId())) {
                    Map<String, Object> subjectData = new HashMap<>();
                    subjectData.put("subjectId", subject.getSubjectId());
                    subjectData.put("name", subject.getName());
                    subjectData.put("code", subject.getCode());
                    subjectData.put("credits", subject.getCredits());
                    subjectData.put("year", subject.getYear());
                    subjectData.put("semester", subject.getSemester());
                    subjectData.put("evaluationType", subject.getEvaluationType());
                    result.add(subjectData);
                }
            }

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("Failed to fetch available subjects", e);
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to fetch available subjects",
                    "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 GET ENROLLED SUBJECTS
    // ======================================
    @GetMapping("/my-subjects")
    public ResponseEntity<?> getMySubjects(Authentication auth) {
        try {
                        if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
                        String username = auth.getName();
                        User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new IllegalArgumentException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new IllegalArgumentException("Student not found"));

            List<SubjectStudent> enrollments = subjectStudentRepository.findById_StudentId(student.getStudentId());

            List<Map<String, Object>> result = new ArrayList<>();
                        for (SubjectStudent ss : enrollments) {
                                if (ss == null || ss.getSubject() == null) continue;
                                Subject subject = ss.getSubject();
                                Map<String, Object> subjectData = new HashMap<>();
                                subjectData.put("subjectId", subject.getSubjectId());
                                subjectData.put("name", subject.getName());
                                subjectData.put("code", subject.getCode());
                                subjectData.put("credits", subject.getCredits());
                                subjectData.put("year", subject.getYear());
                                subjectData.put("semester", subject.getSemester());
                                subjectData.put("evaluationType", subject.getEvaluationType());
                                result.add(subjectData);
                        }

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("Failed to fetch enrolled subjects", e);
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to fetch enrolled subjects",
                    "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 ENROLL in a subject
    // ======================================
    @PostMapping("/enroll/{subjectId}")
    @Transactional
    public ResponseEntity<?> enrollInSubject(
            @PathVariable UUID subjectId,
            Authentication auth
    ) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
            if (subjectId == null) return ResponseEntity.badRequest().body(Map.of("error","subjectId is required"));
            Objects.requireNonNull(subjectId);
            String username = auth.getName();
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new IllegalArgumentException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new IllegalArgumentException("Student not found"));

            Subject subject = subjectRepository.findById(subjectId)
                    .orElseThrow(() -> new IllegalArgumentException("Subject not found"));

            // Validate: subject must be from student's program
            UUID subjProgId = subject.getProgram() != null ? subject.getProgram().getProgramId() : null;
            UUID studProgId = student.getProgram() != null ? student.getProgram().getProgramId() : null;
            if (!Objects.equals(subjProgId, studProgId)) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Subject is not from your program"
                ));
            }

            // Validate: subject must be for student's year
                        if (!Objects.equals(subject.getYear(), student.getCurrentYearOfStudy())) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Subject is not for your current year"
                ));
            }

            // Validate: subject must be for student's semester
                        if (subject.getSemester() == null || student.getCurrentSemester() == null || !subject.getSemester().equals(student.getCurrentSemester())) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Subject is not for your current semester"
                ));
            }

                        // Determine active enrollment window for this student
                        Enrollment activeEnroll = findActiveEnrollmentForStudent(student, Enrollment.EnrollmentType.subject);
                        if (activeEnroll == null || activeEnroll.getPeriod() == null) {
                                return ResponseEntity.badRequest().body(Map.of("error", "No active enrollment period found for student"));
                        }

                        // Check if already enrolled (for this period)
                        SubjectStudentId id = new SubjectStudentId(subjectId, student.getStudentId(), activeEnroll.getPeriod().getPeriodId());
                        if (subjectStudentRepository.existsById(id)) {
                                return ResponseEntity.badRequest().body(Map.of(
                                                "error", "Already enrolled in this subject"
                                ));
                        }

                        // Enroll (attach to current period)
                        SubjectStudent enrollment = new SubjectStudent(subject, student, activeEnroll.getPeriod());
                        Objects.requireNonNull(enrollment);
                        subjectStudentRepository.save(enrollment);

            return ResponseEntity.ok(Map.of(
                    "message", "Successfully enrolled in subject"
            ));
        } catch (Exception e) {
            logger.error("Failed to enroll in subject", e);
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to enroll in subject",
                    "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 UNENROLL from a subject
    // ======================================
    @DeleteMapping("/unenroll/{subjectId}")
    @Transactional
    public ResponseEntity<?> unenrollFromSubject(
            @PathVariable UUID subjectId,
            Authentication auth
    ) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
            if (subjectId == null) return ResponseEntity.badRequest().body(Map.of("error","subjectId is required"));
            Objects.requireNonNull(subjectId);
            String username = auth.getName();
            User user = userRepository.findByUsername(username)
                    .orElseThrow(() -> new IllegalArgumentException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new IllegalArgumentException("Student not found"));

                        // Determine active enrollment window for this student
                        Enrollment activeEnroll = findActiveEnrollmentForStudent(student, Enrollment.EnrollmentType.subject);
                        if (activeEnroll == null || activeEnroll.getPeriod() == null) {
                                return ResponseEntity.badRequest().body(Map.of("error", "No active enrollment period found for student"));
                        }

                        SubjectStudentId id = new SubjectStudentId(subjectId, student.getStudentId(), activeEnroll.getPeriod().getPeriodId());

                        if (!subjectStudentRepository.existsById(id)) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Not enrolled in this subject"
                ));
            }

            subjectStudentRepository.deleteById(id);

            return ResponseEntity.ok(Map.of(
                    "message", "Successfully unenrolled from subject"
            ));
        } catch (Exception e) {
            logger.error("Failed to unenroll from subject", e);
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to unenroll from subject",
                    "details", e.getMessage()
            ));
        }
    }

        // ======================================
        // 🔸 Admin: approve a subject enrollment (by composite id)
        // ======================================
        @PatchMapping("/admin/approve/{subjectId}/{studentId}/{periodId}")
        public ResponseEntity<?> adminApproveSubject(
                        @PathVariable UUID subjectId,
                        @PathVariable UUID studentId,
                        @PathVariable UUID periodId,
                        Authentication auth
        ) {
                try {
                        if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
                        String username = auth.getName();
                        // Authentication.getName() may return email or username — try both
                        User approver = userRepository.findByEmail(username)
                                .or(() -> userRepository.findByUsername(username))
                                .orElseThrow(() -> new IllegalArgumentException("User not found"));

                        SubjectStudentId id = new SubjectStudentId(subjectId, studentId, periodId);
                        Optional<SubjectStudent> opt = subjectStudentRepository.findById(id);
                        if (opt.isEmpty()) return ResponseEntity.status(404).body(Map.of("error","Enrollment not found"));

                        SubjectStudent enrollment = opt.get();
                        enrollment.setApprovedBy(approver);
                        enrollment.setApprovedAt(LocalDateTime.now());
                        subjectStudentRepository.save(enrollment);

                        return ResponseEntity.ok(Map.of("message","Enrollment approved"));
                } catch (Exception e) {
                        logger.error("Failed to admin-approve subject enrollment", e);
                        return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
                }
        }

        // ======================================
        // 🔸 Admin: unapprove a subject enrollment (by composite id)
        // ======================================
        @PatchMapping("/admin/unapprove/{subjectId}/{studentId}/{periodId}")
        public ResponseEntity<?> adminUnapproveSubject(
                        @PathVariable UUID subjectId,
                        @PathVariable UUID studentId,
                        @PathVariable UUID periodId,
                        Authentication auth
        ) {
                try {
                        // auth checked for admin elsewhere; still validate
                        SubjectStudentId id = new SubjectStudentId(subjectId, studentId, periodId);
                        Optional<SubjectStudent> opt = subjectStudentRepository.findById(id);
                        if (opt.isEmpty()) return ResponseEntity.status(404).body(Map.of("error","Enrollment not found"));

                        SubjectStudent enrollment = opt.get();
                        enrollment.setApprovedBy(null);
                        enrollment.setApprovedAt(null);
                        subjectStudentRepository.save(enrollment);

                        return ResponseEntity.ok(Map.of("message","Enrollment unapproved"));
                } catch (Exception e) {
                        logger.error("Failed to admin-unapprove subject enrollment", e);
                        return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
                }
        }
}
