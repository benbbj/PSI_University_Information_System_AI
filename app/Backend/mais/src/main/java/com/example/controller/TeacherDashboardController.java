package com.example.controller;

import com.example.entity.*;
import com.example.repository.*;
import com.example.repository.EnrollmentRepository;
import com.example.repository.PeriodRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.util.*;
import java.util.stream.Collectors;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/admin/teacher/dashboard")
public class TeacherDashboardController {

    private final TeacherRepository teacherRepository;
    private final SubjectRepository subjectRepository;
    private final SubjectStudentRepository subjectStudentRepository;
    private final SubjectGradeRepository gradeRepository;
    private final StudentRepository studentRepository;
    private final SubjectTeacherRepository subjectTeacherRepository;

    private final EnrollmentRepository enrollmentRepository;
    private final PeriodRepository periodRepository;
        public TeacherDashboardController(
            TeacherRepository teacherRepository,
            SubjectRepository subjectRepository,
            SubjectStudentRepository subjectStudentRepository,
            SubjectGradeRepository gradeRepository,
            StudentRepository studentRepository,
            SubjectTeacherRepository subjectTeacherRepository,
                EnrollmentRepository enrollmentRepository,
                PeriodRepository periodRepository
        ) {
        this.teacherRepository = teacherRepository;
        this.subjectRepository = subjectRepository;
        this.subjectStudentRepository = subjectStudentRepository;
        this.gradeRepository = gradeRepository;
        this.studentRepository = studentRepository;
        this.subjectTeacherRepository = subjectTeacherRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.periodRepository = periodRepository;
    }

    private static final Logger logger = LoggerFactory.getLogger(TeacherDashboardController.class);

    // ======================================
    // 🔹 GET all subjects for a teacher with student counts
    // ======================================
    @GetMapping("/subjects/{teacherId}")
    @SuppressWarnings("unused")
    public ResponseEntity<?> getTeacherSubjects(@PathVariable UUID teacherId,
                                                @RequestParam(name = "periodId", required = false) UUID periodId) {
        try {
            if (teacherId == null) return ResponseEntity.badRequest().body(Map.of("error","teacherId is required"));
                Objects.requireNonNull(teacherId);
                final UUID tId = Objects.requireNonNull(teacherId);
                Teacher teacher = teacherRepository.findById(tId)
                    .orElseThrow(() -> new RuntimeException("Teacher not found"));

                // Keep the requested periodId as final so it can be used in lambdas
                final UUID requestedPeriodId = periodId;

                // Get all subjects taught by this teacher
                List<SubjectTeacher> subjectTeachers = subjectTeacherRepository.findByTeacher_TeacherId(tId);

            List<Map<String, Object>> subjects = new ArrayList<>();
            if (subjectTeachers != null) {
                for (SubjectTeacher st : subjectTeachers) {
                    if (st == null || st.getSubject() == null) continue;
                    // If a periodId was requested, only include assignments for that period
                    if (requestedPeriodId != null) {
                        if (st.getPeriod() == null || !requestedPeriodId.equals(st.getPeriod().getPeriodId())) {
                            continue;
                        }
                    }
                    Subject subject = st.getSubject();
                    // Count students enrolled. If a period was requested, count only enrollments for that period.
                    Long studentCount = 0L;
                    if (subject.getSubjectId() != null) {
                        if (requestedPeriodId == null) {
                            studentCount = subjectStudentRepository.countStudentsInSubject(subject.getSubjectId());
                        } else {
                            // Filter enrollments for the given periodId
                            List<com.example.entity.SubjectStudent> enrollmentsForSubject = subjectStudentRepository.findById_SubjectId(subject.getSubjectId());
                            if (enrollmentsForSubject != null) {
                                studentCount = enrollmentsForSubject.stream()
                                        .filter(Objects::nonNull)
                                        .filter(ss -> ss.getId() != null && requestedPeriodId.equals(ss.getId().getPeriodId()))
                                        .count();
                            }
                        }
                    }
                    Map<String, Object> subjectData = new HashMap<>();
                    subjectData.put("subjectId", subject.getSubjectId());
                    subjectData.put("name", subject.getName());
                    subjectData.put("code", subject.getCode());
                    subjectData.put("credits", subject.getCredits());
                    subjectData.put("evaluationType", subject.getEvaluationType());
                    subjectData.put("zapocetPercent", subject.getZapocetPercent());
                    subjectData.put("examPercent", subject.getExamPercent());
                    subjectData.put("studentCount", studentCount);
                    subjectData.put("role", st.getRole()); // leader, lecturer, tutor
                    // Include semester/year so frontend can filter subjects by period
                    subjectData.put("semester", subject.getSemester());
                    subjectData.put("year", subject.getYear());
                    subjects.add(subjectData);
                }
            }

            return ResponseEntity.ok(subjects);
        } catch (Exception e) {
            logger.error("Error getting teacher subjects", e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 GET students and their grades for a specific subject
    // ======================================
    @GetMapping("/subject/{subjectId}/students")
    @SuppressWarnings("unused")
        public ResponseEntity<?> getStudentGrades(
            @PathVariable UUID subjectId,
            @RequestParam UUID teacherId,
            @RequestParam(name = "periodId", required = false) UUID periodId
        ) {
        try {
            if (subjectId == null) return ResponseEntity.badRequest().body(Map.of("error","subjectId is required"));
            if (teacherId == null) return ResponseEntity.badRequest().body(Map.of("error","teacherId is required"));
            Objects.requireNonNull(subjectId);
            Objects.requireNonNull(teacherId);
            final UUID sId = Objects.requireNonNull(subjectId);
            final UUID tId = Objects.requireNonNull(teacherId);
            Subject subject = subjectRepository.findById(sId)
                .orElseThrow(() -> new RuntimeException("Subject not found"));

            Teacher teacher = teacherRepository.findById(tId)
                .orElseThrow(() -> new RuntimeException("Teacher not found"));

            // Get all students enrolled in this subject
            List<SubjectStudent> enrollments = subjectStudentRepository.findById_SubjectId(sId);
            // If a periodId is provided, filter enrollments to that period only
            if (periodId != null) {
                final UUID pid = periodId;
                enrollments = enrollments.stream()
                        .filter(Objects::nonNull)
                        .filter(ss -> ss.getId() != null && pid.equals(ss.getId().getPeriodId()))
                        .collect(Collectors.toList());
            }

            // Preload grades for the subject (with students) and build a map by studentId
            List<SubjectGrade> allGradesForSubject = gradeRepository.findBySubjectWithStudents(sId);
            Map<UUID, SubjectGrade> gradeByStudent = new HashMap<>();
            for (SubjectGrade g : allGradesForSubject) {
                if (g == null || g.getStudent() == null) continue;
                // if periodId specified, only keep grade with matching period
                if (periodId == null || (g.getPeriod() != null && periodId.equals(g.getPeriod().getPeriodId()))) {
                    if (g.getStudent().getStudentId() != null) gradeByStudent.put(g.getStudent().getStudentId(), g);
                }
            }

            List<Map<String, Object>> studentGrades = enrollments.stream().map(enrollment -> {
                Student student = enrollment.getStudent();

                Map<String, Object> data = new HashMap<>();

                // Student info
                data.put("studentId", student.getStudentId());
                data.put("studentName", student.getName());
                data.put("email", student.getUser() != null ? student.getUser().getEmail() : null);

                // Grade info (respecting periodId when provided)
                SubjectGrade grade = gradeByStudent.get(student.getStudentId());
                if (grade != null) {
                    data.put("gradeId", grade.getGradeId());
                    data.put("zapocetPoints", grade.getZapocetPoints());
                    data.put("examPoints", grade.getExamPoints());
                    data.put("finalPoints", grade.getFinalPoints());
                    data.put("finalGrade", grade.getFinalGrade());
                    data.put("zapocetDate", grade.getZapocetDate());
                    data.put("examDate", grade.getExamDate());
                    data.put("finalGradeDate", grade.getFinalGradeDate());
                    data.put("notes", grade.getNotes());
                } else {
                    data.put("gradeId", null);
                    data.put("zapocetPoints", null);
                    data.put("examPoints", null);
                    data.put("finalPoints", null);
                    data.put("finalGrade", null);
                    data.put("zapocetDate", null);
                    data.put("examDate", null);
                    data.put("finalGradeDate", null);
                    data.put("notes", null);
                }

                return data;
            }).collect(Collectors.toList());

            Map<String, Object> response = new HashMap<>();
            response.put("subject", Map.of(
                    "subjectId", subject.getSubjectId(),
                    "name", subject.getName(),
                    "code", subject.getCode(),
                    "evaluationType", subject.getEvaluationType(),
                    "zapocetPercent", subject.getZapocetPercent(),
                    "examPercent", subject.getExamPercent()
            ));
            response.put("students", studentGrades);

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error getting student grades for subject", e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 UPDATE grade for a student (zapocet, exam, or final)
    // ======================================
    @PostMapping("/grade")
    @Transactional
    public ResponseEntity<?> updateGrade(@RequestBody Map<String, Object> payload) {
        try {
            if (payload == null) return ResponseEntity.badRequest().body(Map.of("error","payload required"));
            final UUID subjectId;
            final UUID studentId;
            final UUID teacherId;
            try {
                subjectId = UUID.fromString(Objects.requireNonNull(payload.get("subjectId")).toString());
                studentId = UUID.fromString(Objects.requireNonNull(payload.get("studentId")).toString());
                teacherId = UUID.fromString(Objects.requireNonNull(payload.get("teacherId")).toString());
            } catch (Exception ex) {
                logger.error("Invalid UUID in updateGrade payload", ex);
                return ResponseEntity.badRequest().body(Map.of("error","Invalid UUID in payload"));
            }

            // Try to resolve period from payload (fallback to most recent subject period)
            Period period = null;
            if (payload.containsKey("periodId") && payload.get("periodId") != null) {
                try {
                    UUID periodId = UUID.fromString(payload.get("periodId").toString());
                    Objects.requireNonNull(periodId);
                    period = periodRepository.findById(periodId).orElse(null);
                } catch (Exception ex) {
                    logger.debug("Ignoring invalid periodId in updateGrade", ex);
                }
            }
            if (period == null) {
                period = enrollmentRepository.findByEnrollmentTypeOrderByStartDateDesc(Enrollment.EnrollmentType.subject).stream().findFirst().map(Enrollment::getPeriod).orElse(null);
            }

                Objects.requireNonNull(subjectId);
                Objects.requireNonNull(studentId);
                Objects.requireNonNull(teacherId);
                        final UUID sId = Objects.requireNonNull(subjectId);
                        final UUID stId = Objects.requireNonNull(studentId);
                        final UUID tId = Objects.requireNonNull(teacherId);
                        Subject subject = subjectRepository.findById(sId)
                            .orElseThrow(() -> new RuntimeException("Subject not found"));
                        Student student = studentRepository.findById(stId)
                            .orElseThrow(() -> new RuntimeException("Student not found"));
                        Teacher teacher = teacherRepository.findById(tId)
                            .orElseThrow(() -> new RuntimeException("Teacher not found"));

                // Find existing grade for this subject/student in the target period (if available), otherwise fall back
                SubjectGrade grade = null;
                if (period != null) {
                    grade = gradeRepository.findBySubject_SubjectIdAndStudent_StudentIdAndPeriod_PeriodId(sId, stId, period.getPeriodId()).orElse(null);
                }
                if (grade == null) {
                    grade = gradeRepository.findBySubject_SubjectIdAndStudent_StudentId(sId, stId).orElse(new SubjectGrade());
                }

            // Set references if new
            if (grade.getGradeId() == null) {
                grade.setSubject(subject);
                grade.setStudent(student);
                grade.setTeacher(teacher);
                if (period != null) {
                    grade.setPeriod(period);
                }
            }

            String evaluationType = subject.getEvaluationType();

            // Update zapocet points
            if (payload.containsKey("zapocetPoints")) {
                Integer zapocetPoints = toInteger(payload.get("zapocetPoints"));
                grade.setZapocetPoints(zapocetPoints);
                if (zapocetPoints != null) {
                    grade.setZapocetDate(LocalDate.now());
                }
            }

            // Update exam points
            if (payload.containsKey("examPoints")) {
                Integer examPoints = toInteger(payload.get("examPoints"));
                grade.setExamPoints(examPoints);
                if (examPoints != null) {
                    grade.setExamDate(LocalDate.now());
                }
            }

            // Auto-calculate final points and grade based on evaluation type
            if ("Zápočet + Skúška".equalsIgnoreCase(evaluationType)) {
                // Both zapocet and exam required
                if (grade.getZapocetPoints() != null && grade.getExamPoints() != null) {
                    // Calculate weighted total (zapocet is out of zapocetPercent, exam is out of examPercent)
                    int totalPoints = grade.getZapocetPoints() + grade.getExamPoints();
                    grade.setFinalPoints(totalPoints);
                    grade.setFinalGrade(SubjectGrade.calculateLetterGrade(totalPoints));
                    grade.setFinalGradeDate(LocalDate.now());
                }
            } else if ("Klasifikovaný zápočet".equalsIgnoreCase(evaluationType)) {
                // Only zapocet, which is the final grade (0-100 points)
                if (grade.getZapocetPoints() != null) {
                    grade.setFinalPoints(grade.getZapocetPoints());
                    grade.setFinalGrade(SubjectGrade.calculateLetterGrade(grade.getZapocetPoints()));
                    grade.setFinalGradeDate(LocalDate.now());
                }
            } else if ("Zapocet".equalsIgnoreCase(evaluationType)) {
                // Simple pass/fail zapocet (0-100 points)
                if (grade.getZapocetPoints() != null) {
                    grade.setFinalPoints(grade.getZapocetPoints());
                    grade.setFinalGrade(SubjectGrade.calculateLetterGrade(grade.getZapocetPoints()));
                    grade.setFinalGradeDate(LocalDate.now());
                }
            }

            // Update notes
            if (payload.containsKey("notes")) {
                Object notes = payload.get("notes");
                grade.setNotes(notes != null ? notes.toString() : null);
            }

            SubjectGrade saved = gradeRepository.save(grade);

            Map<String, Object> response = new HashMap<>();
            response.put("gradeId", saved.getGradeId());
            response.put("zapocetPoints", saved.getZapocetPoints());
            response.put("examPoints", saved.getExamPoints());
            response.put("finalPoints", saved.getFinalPoints());
            response.put("finalGrade", saved.getFinalGrade());
            response.put("zapocetDate", saved.getZapocetDate());
            response.put("examDate", saved.getExamDate());
            response.put("finalGradeDate", saved.getFinalGradeDate());
            response.put("notes", saved.getNotes());

            return ResponseEntity.ok(response);
        } catch (Exception e) {
            logger.error("Error updating grade", e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 BULK UPDATE grades for multiple students
    // ======================================
    @PostMapping("/grade/bulk")
    @Transactional
    public ResponseEntity<?> bulkUpdateGrades(@RequestBody Map<String, Object> payload) {
        try {
            if (payload == null) return ResponseEntity.badRequest().body(Map.of("error","payload required"));
            final UUID subjectId;
            final UUID teacherId;
            try {
                subjectId = UUID.fromString(Objects.requireNonNull(payload.get("subjectId")).toString());
                teacherId = UUID.fromString(Objects.requireNonNull(payload.get("teacherId")).toString());
            } catch (Exception ex) {
                logger.error("Invalid UUID in bulkUpdateGrades payload", ex);
                return ResponseEntity.badRequest().body(Map.of("error","Invalid UUID in payload"));
            }
            @SuppressWarnings("unchecked")
            List<Map<String, Object>> grades = payload.get("grades") instanceof List ? (List<Map<String, Object>>) payload.get("grades") : Collections.emptyList();
            // resolve period for bulk operation: prefer provided periodId, else most recent subject period
            Period bulkPeriod = null;
            if (payload.containsKey("periodId") && payload.get("periodId") != null) {
                try {
                    UUID periodId = UUID.fromString(payload.get("periodId").toString());
                    Objects.requireNonNull(periodId);
                    bulkPeriod = periodRepository.findById(periodId).orElse(null);
                } catch (Exception ex) {
                    logger.debug("Ignoring invalid periodId in bulkUpdateGrades", ex);
                }
            }
            if (bulkPeriod == null) {
                bulkPeriod = enrollmentRepository.findByEnrollmentTypeOrderByStartDateDesc(Enrollment.EnrollmentType.subject).stream().findFirst().map(Enrollment::getPeriod).orElse(null);
            }

                Objects.requireNonNull(subjectId);
                final UUID subjId = Objects.requireNonNull(subjectId);
                Subject subject = subjectRepository.findById(subjId)
                    .orElseThrow(() -> new RuntimeException("Subject not found"));
                final UUID tId = Objects.requireNonNull(teacherId);
                Teacher teacher = teacherRepository.findById(tId)
                    .orElseThrow(() -> new RuntimeException("Teacher not found"));

            String evaluationType = subject.getEvaluationType();
            List<SubjectGrade> updatedGrades = new ArrayList<>();

            for (Map<String, Object> gradeData : grades) {
                if (gradeData == null) continue;
                UUID studentId;
                try {
                    studentId = UUID.fromString(Objects.requireNonNull(gradeData.get("studentId")).toString());
                } catch (Exception ex) {
                    logger.debug("Skipping grade row with invalid studentId", ex);
                    continue;
                }
                final UUID stId = Objects.requireNonNull(studentId);
                Student student = studentRepository.findById(stId)
                    .orElseThrow(() -> new RuntimeException("Student not found: " + stId));

                // Find existing grade for this subject/student in the bulkPeriod (if available), otherwise fall back
                SubjectGrade grade = null;
                if (bulkPeriod != null) {
                    grade = gradeRepository.findBySubject_SubjectIdAndStudent_StudentIdAndPeriod_PeriodId(subjId, stId, bulkPeriod.getPeriodId()).orElse(null);
                }
                if (grade == null) {
                    grade = gradeRepository.findBySubject_SubjectIdAndStudent_StudentId(subjId, stId).orElse(new SubjectGrade());
                }

                // Set references if new
                if (grade.getGradeId() == null) {
                    grade.setSubject(subject);
                    grade.setStudent(student);
                    grade.setTeacher(teacher);
                    if (bulkPeriod != null) {
                        grade.setPeriod(bulkPeriod);
                    }
                }

                // Update zapocet points
                if (gradeData.containsKey("zapocetPoints")) {
                    Integer zapocetPoints = toInteger(gradeData.get("zapocetPoints"));
                    grade.setZapocetPoints(zapocetPoints);
                    if (zapocetPoints != null) {
                        grade.setZapocetDate(LocalDate.now());
                    }
                }

                // Update exam points
                if (gradeData.containsKey("examPoints")) {
                    Integer examPoints = toInteger(gradeData.get("examPoints"));
                    grade.setExamPoints(examPoints);
                    if (examPoints != null) {
                        grade.setExamDate(LocalDate.now());
                    }
                }

                // Auto-calculate final points and grade based on evaluation type
                if ("Zápočet + Skúška".equalsIgnoreCase(evaluationType)) {
                    if (grade.getZapocetPoints() != null && grade.getExamPoints() != null) {
                        int totalPoints = grade.getZapocetPoints() + grade.getExamPoints();
                        grade.setFinalPoints(totalPoints);
                        grade.setFinalGrade(SubjectGrade.calculateLetterGrade(totalPoints));
                        grade.setFinalGradeDate(LocalDate.now());
                    }
                } else if ("Klasifikovaný zápočet".equalsIgnoreCase(evaluationType)) {
                    if (grade.getZapocetPoints() != null) {
                        grade.setFinalPoints(grade.getZapocetPoints());
                        grade.setFinalGrade(SubjectGrade.calculateLetterGrade(grade.getZapocetPoints()));
                        grade.setFinalGradeDate(LocalDate.now());
                    }
                } else if ("Zapocet".equalsIgnoreCase(evaluationType)) {
                    if (grade.getZapocetPoints() != null) {
                        grade.setFinalPoints(grade.getZapocetPoints());
                        grade.setFinalGrade(SubjectGrade.calculateLetterGrade(grade.getZapocetPoints()));
                        grade.setFinalGradeDate(LocalDate.now());
                    }
                }

                updatedGrades.add(gradeRepository.save(grade));
            }

            return ResponseEntity.ok(Map.of(
                    "message", "Successfully updated " + updatedGrades.size() + " grades",
                    "count", updatedGrades.size()
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // Helper to safely convert payload numeric values to Integer
    private Integer toInteger(Object val) {
        if (val == null) return null;
        if (val instanceof Number) return ((Number) val).intValue();
        try {
            return Integer.parseInt(val.toString());
        } catch (Exception e) {
            return null;
        }
    }
}
