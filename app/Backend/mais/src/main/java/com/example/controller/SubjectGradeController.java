package com.example.controller;

import com.example.entity.*;
import com.example.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;
import java.util.UUID;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.RequestParam;
import com.example.repository.EnrollmentRepository;
import com.example.repository.PeriodRepository;
import com.example.entity.Period;

@RestController
@RequestMapping("/admin/grades")
public class SubjectGradeController {

    private final SubjectGradeRepository gradeRepository;
    private final SubjectRepository subjectRepository;
    private final StudentRepository studentRepository;
    private final TeacherRepository teacherRepository;
    private final FinalExamTermRepository termRepository;
    @org.springframework.beans.factory.annotation.Autowired
    private EnrollmentRepository enrollmentRepository;
    @org.springframework.beans.factory.annotation.Autowired
    private PeriodRepository periodRepository;

    public SubjectGradeController(
            SubjectGradeRepository gradeRepository,
            SubjectRepository subjectRepository,
            StudentRepository studentRepository,
            TeacherRepository teacherRepository,
            FinalExamTermRepository termRepository
    ) {
        this.gradeRepository = gradeRepository;
        this.subjectRepository = subjectRepository;
        this.studentRepository = studentRepository;
        this.teacherRepository = teacherRepository;
        this.termRepository = termRepository;
    }

    private static final Logger logger = LoggerFactory.getLogger(SubjectGradeController.class);

    // ======================================
    // 🔹 GET all grades for a subject
    // ======================================
    @GetMapping("/subject/{subjectId}")
    public List<Map<String, Object>> getGradesBySubject(@PathVariable UUID subjectId, @RequestParam(name = "periodId", required = false) UUID periodId) {
        List<SubjectGrade> grades = gradeRepository.findBySubjectWithStudents(subjectId);
        if (periodId != null) {
            UUID pid = periodId;
            grades = grades.stream().filter(g -> g.getPeriod() != null && pid.equals(g.getPeriod().getPeriodId())).collect(Collectors.toList());
        } else {
            // No period specified: prefer the most recent Enrollment window -> use its Period
            try {
                Enrollment preferredEnrollment = enrollmentRepository.findByEnrollmentTypeOrderByStartDateDesc(Enrollment.EnrollmentType.subject).stream().findFirst().orElse(null);
                if (preferredEnrollment != null && preferredEnrollment.getPeriod() != null) {
                    UUID pid = preferredEnrollment.getPeriod().getPeriodId();
                    grades = grades.stream().filter(g -> g.getPeriod() != null && pid.equals(g.getPeriod().getPeriodId())).collect(Collectors.toList());
                }
            } catch (Exception ex) {
                logger.debug("Failed to resolve preferred period for subject grades", ex);
            }
        }
        return grades.stream().map(this::convertToDto).collect(Collectors.toList());
    }

    // ======================================
    // 🔹 GET all grades for a student
    // ======================================
    @GetMapping("/student/{studentId}")
    public List<Map<String, Object>> getGradesByStudent(@PathVariable UUID studentId, @RequestParam(name = "periodId", required = false) UUID periodId) {
        if (studentId == null) return Collections.emptyList();
        Objects.requireNonNull(studentId);
        if (periodId != null) {
            return gradeRepository.findByStudent_StudentIdAndPeriod_PeriodId(studentId, periodId).stream().map(this::convertToDto).collect(Collectors.toList());
        }

        // No period specified: try to resolve a student-scoped default (prefer in-progress)
        try {
            Optional<Student> sOpt = studentRepository.findById(studentId);
            if (sOpt.isPresent()) {
                Student student = sOpt.get();
                Enrollment preferredEnrollment = findActiveEnrollmentForStudent(student, Enrollment.EnrollmentType.subject);
                if (preferredEnrollment != null && preferredEnrollment.getPeriod() != null) {
                    UUID pid = preferredEnrollment.getPeriod().getPeriodId();
                    return gradeRepository.findByStudent_StudentIdAndPeriod_PeriodId(studentId, pid).stream().map(this::convertToDto).collect(Collectors.toList());
                }
            }
        } catch (Exception ex) {
            logger.debug("Failed to resolve preferred period for student grades", ex);
        }

        return gradeRepository.findByStudent_StudentId(studentId).stream().map(this::convertToDto).collect(Collectors.toList());
    }

    // ======================================
    // 🔹 GET grade for student in a subject
    // ======================================
    @GetMapping("/subject/{subjectId}/student/{studentId}")
    public ResponseEntity<?> getGrade(@PathVariable UUID subjectId, @PathVariable UUID studentId) {
        return gradeRepository.findBySubject_SubjectIdAndStudent_StudentId(subjectId, studentId)
                .map(grade -> ResponseEntity.ok(convertToDto(grade)))
                .orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 CREATE or UPDATE grade
    // ======================================
    @PostMapping
    @Transactional
    public ResponseEntity<?> createOrUpdateGrade(@RequestBody Map<String, Object> payload) {
        try {
            if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "payload required"));

            final UUID subjectId;
            final UUID studentId;
            final UUID teacherId;
            try {
                subjectId = UUID.fromString(Objects.requireNonNull(payload.get("subjectId")).toString());
                studentId = UUID.fromString(Objects.requireNonNull(payload.get("studentId")).toString());
                teacherId = UUID.fromString(Objects.requireNonNull(payload.get("teacherId")).toString());
            } catch (Exception ex) {
                logger.error("Invalid UUID in createOrUpdateGrade payload", ex);
                return ResponseEntity.badRequest().body(Map.of("error", "Invalid UUID in payload"));
            }

                Objects.requireNonNull(subjectId);
                Objects.requireNonNull(studentId);
                Objects.requireNonNull(teacherId);
                Subject subject = subjectRepository.findById(subjectId)
                    .orElseThrow(() -> new RuntimeException("Subject not found"));
                Student student = studentRepository.findById(studentId)
                    .orElseThrow(() -> new RuntimeException("Student not found"));
                Teacher teacher = teacherRepository.findById(teacherId)
                    .orElseThrow(() -> new RuntimeException("Teacher not found"));

            // Determine period for this grade: payload overrides, otherwise try default for student
            Period period = null;
            Enrollment resolvedEnrollment = null;
            if (payload.containsKey("periodId") && payload.get("periodId") != null) {
                try {
                    UUID pid = UUID.fromString(payload.get("periodId").toString());
                    Objects.requireNonNull(pid);
                    period = periodRepository.findById(pid).orElse(null);
                } catch (Exception ex) {
                    logger.debug("Ignoring invalid periodId in payload", ex);
                }
            }
            if (period == null) {
                resolvedEnrollment = findActiveEnrollmentForStudent(student, Enrollment.EnrollmentType.subject);
                if (resolvedEnrollment != null) period = resolvedEnrollment.getPeriod();
            }

            // Find existing grade for this student/subject in the resolved period (if available), otherwise fallback
            SubjectGrade grade = null;
            if (period != null) {
                grade = gradeRepository.findBySubject_SubjectIdAndStudent_StudentIdAndPeriod_PeriodId(subjectId, studentId, period.getPeriodId()).orElse(null);
            }
            if (grade == null) {
                grade = gradeRepository.findBySubject_SubjectIdAndStudent_StudentId(subjectId, studentId).orElse(new SubjectGrade());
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

            // Update zapocet points (letter grade calculated automatically)
            if (payload.containsKey("zapocetPoints")) {
                Integer zap = toInteger(payload.get("zapocetPoints"));
                if (zap != null) {
                    grade.setZapocetPoints(zap);
                    grade.setZapocetDate(LocalDate.now());
                }
            }

            // Update exam points (letter grade calculated automatically)
            if (payload.containsKey("examPoints")) {
                Integer exam = toInteger(payload.get("examPoints"));
                if (exam != null) {
                    grade.setExamPoints(exam);
                    grade.setExamDate(LocalDate.now());

                    // Link to exam term if provided
                    if (payload.containsKey("examTermId") && payload.get("examTermId") != null) {
                        try {
                            UUID termId = UUID.fromString(payload.get("examTermId").toString());
                            Objects.requireNonNull(termId);
                            termRepository.findById(termId).ifPresent(grade::setExamTerm);
                        } catch (Exception ex) {
                            logger.debug("Invalid examTermId provided", ex);
                        }
                    }
                }
            }

            // Update final points and calculate grade
            if (payload.containsKey("finalPoints")) {
                Integer finalPoints = toInteger(payload.get("finalPoints"));
                if (finalPoints != null) {
                    grade.setFinalPoints(finalPoints);
                    grade.setFinalGrade(SubjectGrade.calculateLetterGrade(finalPoints));
                    grade.setFinalGradeDate(LocalDate.now());
                }
            }

            // Update notes
            if (payload.containsKey("notes")) {
                Object notesObj = payload.get("notes");
                grade.setNotes(notesObj != null ? notesObj.toString() : null);
            }

            SubjectGrade saved = gradeRepository.save(grade);
            return ResponseEntity.ok(convertToDto(saved));
        } catch (Exception e) {
            logger.error("Error creating/updating grade", e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 SET zapocet points
    // ======================================
    @PutMapping("/{gradeId}/zapocet")
    @Transactional
    public ResponseEntity<?> setZapocetPoints(
            @PathVariable UUID gradeId,
            @RequestBody Map<String, Object> payload
    ) {
        if (gradeId == null) return ResponseEntity.badRequest().body(Map.of("error","gradeId is required"));
        Objects.requireNonNull(gradeId);
        return gradeRepository.findById(gradeId).map(grade -> {
            Integer points = toInteger(payload.get("points"));
            grade.setZapocetPoints(points);
            grade.setZapocetDate(LocalDate.now());
            gradeRepository.save(grade);
            return ResponseEntity.ok(convertToDto(grade));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 SET exam points
    // ======================================
    @PutMapping("/{gradeId}/exam")
    @Transactional
    public ResponseEntity<?> setExamPoints(
            @PathVariable UUID gradeId,
            @RequestBody Map<String, Object> payload
    ) {
        if (gradeId == null) return ResponseEntity.badRequest().body(Map.of("error","gradeId is required"));
        Objects.requireNonNull(gradeId);
        return gradeRepository.findById(gradeId).map(grade -> {
            Integer points = toInteger(payload.get("points"));
            grade.setExamPoints(points);
            grade.setExamDate(LocalDate.now());
            
            if (payload.containsKey("examTermId") && payload.get("examTermId") != null) {
                try {
                    UUID termId = UUID.fromString(payload.get("examTermId").toString());
                    Objects.requireNonNull(termId);
                    termRepository.findById(termId).ifPresent(grade::setExamTerm);
                } catch (Exception ex) {
                    logger.debug("Invalid examTermId in setExamPoints", ex);
                }
            }
            
            gradeRepository.save(grade);
            return ResponseEntity.ok(convertToDto(grade));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 SET exam grade (POST for create/update)
    // ======================================
    @PostMapping("/exam")
    @Transactional
    public ResponseEntity<?> setExamGradePost(@RequestBody Map<String, Object> payload) {
        try {
            if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "payload required"));
            final UUID subjectId;
            final UUID studentId;
            try {
                subjectId = UUID.fromString(Objects.requireNonNull(payload.get("subjectId")).toString());
                studentId = UUID.fromString(Objects.requireNonNull(payload.get("studentId")).toString());
            } catch (Exception ex) {
                logger.error("Invalid UUID in setExamGradePost payload", ex);
                return ResponseEntity.badRequest().body(Map.of("error", "Invalid UUID in payload"));
            }
            Integer examPoints = toInteger(payload.get("examPoints"));

                Objects.requireNonNull(subjectId);
                Objects.requireNonNull(studentId);
                Subject subject = subjectRepository.findById(subjectId)
                    .orElseThrow(() -> new RuntimeException("Subject not found"));
                Student student = studentRepository.findById(studentId)
                    .orElseThrow(() -> new RuntimeException("Student not found"));

            // Determine period if provided (optional) and try to find period-scoped grade first
            Period period = null;
            if (payload.containsKey("periodId") && payload.get("periodId") != null) {
                try {
                    UUID pid = UUID.fromString(payload.get("periodId").toString());
                    Objects.requireNonNull(pid);
                    period = periodRepository.findById(pid).orElse(null);
                } catch (Exception ex) {
                    logger.debug("Invalid periodId in setExamGradePost", ex);
                }
            }

            // Find existing grade (prefer period-scoped), otherwise create new
            SubjectGrade grade = null;
            if (period != null) {
                grade = gradeRepository.findBySubject_SubjectIdAndStudent_StudentIdAndPeriod_PeriodId(subjectId, studentId, period.getPeriodId()).orElse(null);
            }
            if (grade == null) {
                grade = gradeRepository.findBySubject_SubjectIdAndStudent_StudentId(subjectId, studentId).orElse(new SubjectGrade());
            }

            // Set references if new
            if (grade.getGradeId() == null) {
                grade.setSubject(subject);
                grade.setStudent(student);

                // Try to get teacher from payload or use default
                if (payload.containsKey("teacherId") && payload.get("teacherId") != null) {
                    try {
                        UUID teacherId = UUID.fromString(payload.get("teacherId").toString());
                        Objects.requireNonNull(teacherId);
                        Teacher teacher = teacherRepository.findById(teacherId)
                                .orElseThrow(() -> new RuntimeException("Teacher not found"));
                        grade.setTeacher(teacher);
                    } catch (Exception ex) {
                        logger.debug("Invalid teacherId in setExamGradePost", ex);
                    }
                }
                if (period != null) {
                    grade.setPeriod(period);
                }
                if (period != null) {
                    grade.setPeriod(period);
                }
            }

            // Set exam points
            grade.setExamPoints(examPoints);
            grade.setExamDate(LocalDate.now());

            // Link to exam term if provided
            if (payload.containsKey("examTermId") && payload.get("examTermId") != null) {
                try {
                    UUID termId = UUID.fromString(payload.get("examTermId").toString());
                    Objects.requireNonNull(termId);
                    termRepository.findById(termId).ifPresent(grade::setExamTerm);
                } catch (Exception ex) {
                    logger.debug("Invalid examTermId in setExamGradePost", ex);
                }
            }

            // Auto-calculate final points and grade based on evaluation type
            String evaluationType = subject.getEvaluationType();
            if ("Zápočet + Skúška".equalsIgnoreCase(evaluationType)) {
                // For "Zapocet + Skuska", need both zapocet and exam
                if (grade.getZapocetPoints() != null && grade.getExamPoints() != null) {
                    int totalPoints = grade.getZapocetPoints() + grade.getExamPoints();
                    grade.setFinalPoints(totalPoints);
                    grade.setFinalGrade(SubjectGrade.calculateLetterGrade(totalPoints));
                    grade.setFinalGradeDate(LocalDate.now());
                }
            }

            gradeRepository.save(grade);
            return ResponseEntity.ok(convertToDto(grade));
        } catch (Exception e) {
            logger.error("Error in setExamGradePost", e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 SET final points (manually override calculated grade)
    // ======================================
    @PutMapping("/{gradeId}/final")
    @Transactional
    public ResponseEntity<?> setFinalGrade(
            @PathVariable UUID gradeId,
            @RequestBody Map<String, Object> payload
    ) {
        if (gradeId == null) return ResponseEntity.badRequest().body(Map.of("error","gradeId is required"));
        Objects.requireNonNull(gradeId);
        return gradeRepository.findById(gradeId).map(grade -> {
            Integer points = toInteger(payload.get("points"));
            grade.setFinalPoints(points);
            grade.setFinalGrade(SubjectGrade.calculateLetterGrade(points));
            grade.setFinalGradeDate(LocalDate.now());
            gradeRepository.save(grade);
            return ResponseEntity.ok(convertToDto(grade));
        }).orElse(ResponseEntity.notFound().build());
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

    // --- Enrollment resolution helpers (migrated from EnrollmentPeriodService logic) ---
    private Enrollment findActiveEnrollmentForStudent(Student student, Enrollment.EnrollmentType type) {
        if (student == null) return null;
        UUID programId = student.getProgram() != null ? student.getProgram().getProgramId() : null;
        Integer yearOfStudy = student.getCurrentYearOfStudy();
        LocalDateTime now = LocalDateTime.now();

        // 0) Prefer enrollments explicitly active
        List<Enrollment> inProgress = enrollmentRepository.findByEnrollmentTypeAndIsActiveTrueOrderByStartDateDesc(type);
        if (inProgress != null && !inProgress.isEmpty()) {
            Enrollment matched = matchEnrollmentByScope(inProgress, programId, yearOfStudy);
            if (matched != null) return matched;
        }

        // 1) Prefer open enrollments
        List<Enrollment> open = enrollmentRepository.findOpenEnrollmentsForStudent(type, programId, yearOfStudy, now);
        if (open != null && !open.isEmpty()) return open.get(0);

        // 2) Fall back to most recent enrollment by type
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

    // ======================================
    // 🔹 CALCULATE final grade from zapocet + exam points
    // Now automatic: finalPoints = zapocetPoints + examPoints (or based on evaluation type)
    // ======================================
    @PostMapping("/{gradeId}/calculate-final")
    @Transactional
    public ResponseEntity<?> calculateFinalGrade(@PathVariable UUID gradeId) {
        if (gradeId == null) return ResponseEntity.badRequest().body(Map.of("error","gradeId is required"));
        Objects.requireNonNull(gradeId);
        return gradeRepository.findById(gradeId).map(grade -> {
            // Get evaluation type from subject
            String evaluationType = grade.getSubject().getEvaluationType();
            
            if ("Zápočet + Skúška".equals(evaluationType)) {
                // Need both zapocet and exam points
                if (grade.getZapocetPoints() != null && grade.getExamPoints() != null) {
                    Integer finalPoints = grade.getZapocetPoints() + grade.getExamPoints();
                    grade.setFinalPoints(finalPoints);
                    grade.setFinalGrade(SubjectGrade.calculateLetterGrade(finalPoints));
                    grade.setFinalGradeDate(LocalDate.now());
                    gradeRepository.save(grade);
                    return ResponseEntity.ok(convertToDto(grade));
                } else {
                    return ResponseEntity.badRequest()
                            .body(Map.of("error", "Cannot calculate final grade: missing zapocet or exam points"));
                }
            } else if ("Klasifikovaný zápočet".equals(evaluationType)) {
                // Only need zapocet points
                if (grade.getZapocetPoints() != null) {
                    grade.setFinalPoints(grade.getZapocetPoints());
                    grade.setFinalGrade(SubjectGrade.calculateLetterGrade(grade.getZapocetPoints()));
                    grade.setFinalGradeDate(LocalDate.now());
                    gradeRepository.save(grade);
                    return ResponseEntity.ok(convertToDto(grade));
                } else {
                    return ResponseEntity.badRequest()
                            .body(Map.of("error", "Cannot calculate final grade: missing zapocet points"));
                }
            } else if ("Zapocet".equals(evaluationType)) {
                // Simple pass/fail - no points calculation
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Cannot calculate points for simple Zapocet (pass/fail)"));
            }
            
            return ResponseEntity.badRequest()
                    .body(Map.of("error", "Unknown evaluation type: " + evaluationType));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 DELETE grade
    // ======================================
    @DeleteMapping("/{gradeId}")
    @Transactional
    public ResponseEntity<?> deleteGrade(@PathVariable UUID gradeId) {
        if (gradeId == null) return ResponseEntity.badRequest().body(Map.of("error","gradeId is required"));
        Objects.requireNonNull(gradeId);
        return gradeRepository.findById(gradeId).map(grade -> {
            Objects.requireNonNull(grade);
            gradeRepository.delete(grade);
            return ResponseEntity.ok(Map.of("message", "Grade deleted successfully"));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // Helper: Convert entity to DTO
    // ======================================
    private Map<String, Object> convertToDto(SubjectGrade grade) {
        Map<String, Object> dto = new HashMap<>();
        dto.put("gradeId", grade.getGradeId().toString());
        
        // Zapocet - points only (letter grade calculated from finalPoints)
        dto.put("zapocetPoints", grade.getZapocetPoints());
        dto.put("zapocetDate", grade.getZapocetDate() != null ? grade.getZapocetDate().toString() : null);
        
        // Exam - points only (letter grade calculated from finalPoints)
        dto.put("examPoints", grade.getExamPoints());
        dto.put("examDate", grade.getExamDate() != null ? grade.getExamDate().toString() : null);
        
        // Final - both points and letter grade
        dto.put("finalPoints", grade.getFinalPoints());
        dto.put("finalGrade", grade.getFinalGrade());
        dto.put("finalGradeDate", grade.getFinalGradeDate() != null ? grade.getFinalGradeDate().toString() : null);
        
        dto.put("notes", grade.getNotes());
        dto.put("createdAt", grade.getCreatedAt().toString());
        dto.put("updatedAt", grade.getUpdatedAt().toString());

        if (grade.getSubject() != null) {
            Map<String, Object> subject = new HashMap<>();
            subject.put("subjectId", grade.getSubject().getSubjectId().toString());
            subject.put("name", grade.getSubject().getName());
            subject.put("code", grade.getSubject().getCode());
            subject.put("credits", grade.getSubject().getCredits());
            dto.put("subject", subject);
        }

        if (grade.getStudent() != null) {
            Map<String, Object> student = new HashMap<>();
            student.put("studentId", grade.getStudent().getStudentId().toString());
            student.put("name", grade.getStudent().getName());
            student.put("studentNumber", grade.getStudent().getStudentNumber());
            dto.put("student", student);
        }

        if (grade.getTeacher() != null) {
            Map<String, Object> teacher = new HashMap<>();
            teacher.put("teacherId", grade.getTeacher().getTeacherId().toString());
            teacher.put("name", grade.getTeacher().getName());
            dto.put("teacher", teacher);
        }

        if (grade.getExamTerm() != null) {
            Map<String, Object> term = new HashMap<>();
            term.put("termId", grade.getExamTerm().getTermId().toString());
            term.put("examDate", grade.getExamTerm().getExamDate().toString());
            dto.put("examTerm", term);
        }

        return dto;
    }
}
