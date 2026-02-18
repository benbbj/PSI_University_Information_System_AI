package com.example.controller;

import com.example.entity.Subject;
import com.example.entity.Program;
import com.example.entity.Faculty;
import com.example.entity.Teacher;
import com.example.entity.SubjectTeacher;
import com.example.repository.SubjectRepository;
import com.example.repository.ProgramRepository;
import com.example.repository.FacultyRepository;
import com.example.repository.TeacherRepository;
import com.example.repository.SubjectTeacherRepository;
import com.example.repository.PeriodRepository;
import com.example.entity.Period;
import org.springframework.http.ResponseEntity;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.Objects;

@RestController
@RequestMapping("/admin/subjects")
public class SubjectController {

    private static final Logger logger = LoggerFactory.getLogger(SubjectController.class);

    private final SubjectRepository subjectRepository;
    private final ProgramRepository programRepository;
    private final FacultyRepository facultyRepository;
    private final TeacherRepository teacherRepository;
    private final SubjectTeacherRepository subjectTeacherRepository;
    private final PeriodRepository periodRepository;

    public SubjectController(
            SubjectRepository subjectRepository,
            ProgramRepository programRepository,
            FacultyRepository facultyRepository,
            TeacherRepository teacherRepository,
            SubjectTeacherRepository subjectTeacherRepository,
            PeriodRepository periodRepository
    ) {
        this.subjectRepository = subjectRepository;
        this.programRepository = programRepository;
        this.facultyRepository = facultyRepository;
        this.teacherRepository = teacherRepository;
        this.subjectTeacherRepository = subjectTeacherRepository;
        this.periodRepository = periodRepository;
    }

    // ======================================
    // 🔹 GET all subjects
    // ======================================
    @GetMapping
    public List<Subject> getAllSubjects() {
        return subjectRepository.findAll();
    }

    // ======================================
    // 🔹 GET subject by ID
    // ======================================
    @GetMapping("/{subjectId}")
    public ResponseEntity<Subject> getSubjectById(@PathVariable UUID subjectId) {
        if (subjectId == null) return ResponseEntity.badRequest().build();
        Objects.requireNonNull(subjectId);
        return subjectRepository.findById(subjectId)
            .map(ResponseEntity::ok)
            .orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 CREATE subject
    // ======================================
    @PostMapping
    public ResponseEntity<?> createSubject(@RequestBody Map<String, Object> payload) {
        try {
            if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "payload is required"));

            String name = (String) payload.get("name");
            String code = (String) payload.get("code");

            Object creditsObj = payload.get("credits");
            Integer credits = creditsObj instanceof Number ? ((Number) creditsObj).intValue() : null;
            if (credits == null) return ResponseEntity.badRequest().body(Map.of("error", "credits is required and must be a number"));

            Object yearObj = payload.get("year");
            Integer year = yearObj instanceof Number ? ((Number) yearObj).intValue() : null;
            if (year == null) return ResponseEntity.badRequest().body(Map.of("error", "year is required and must be a number"));

            String semester = (String) payload.get("semester");
            String evaluationType = (String) payload.get("evaluationType");
            String zapocetPercent = (String) payload.get("zapocetPercent");
            String examPercent = (String) payload.get("examPercent");

            Object programIdObj = payload.get("programId");
            if (!(programIdObj instanceof String)) return ResponseEntity.badRequest().body(Map.of("error", "programId is required and must be a UUID string"));
            UUID programId;
            try { programId = UUID.fromString((String) programIdObj); } catch (IllegalArgumentException ex) { return ResponseEntity.badRequest().body(Map.of("error","Invalid programId")); }

            Object facultyIdObj = payload.get("facultyId");
            if (!(facultyIdObj instanceof String)) return ResponseEntity.badRequest().body(Map.of("error", "facultyId is required and must be a UUID string"));
            UUID facultyId;
            try { facultyId = UUID.fromString((String) facultyIdObj); } catch (IllegalArgumentException ex) { return ResponseEntity.badRequest().body(Map.of("error","Invalid facultyId")); }

                Objects.requireNonNull(programId);
                Objects.requireNonNull(facultyId);
                Program program = programRepository.findById(programId)
                    .orElseThrow(() -> new IllegalArgumentException("Program not found"));
                Faculty faculty = facultyRepository.findById(facultyId)
                    .orElseThrow(() -> new IllegalArgumentException("Faculty not found"));

            Subject subject = new Subject();
            subject.setName(name);
            subject.setCode(code);
            subject.setCredits(credits);
            subject.setYear(year);
            subject.setSemester(semester);
            subject.setEvaluationType(evaluationType);
            subject.setZapocetPercent(zapocetPercent);
            subject.setExamPercent(examPercent);
            subject.setProgram(program);
            subject.setFaculty(faculty);

            subjectRepository.save(subject);
            return ResponseEntity.ok(subject);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to create subject",
                    "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 UPDATE subject
    // ======================================
    @PutMapping("/{subjectId}")
    public ResponseEntity<?> updateSubject(@PathVariable UUID subjectId, @RequestBody Map<String, Object> payload) {
        if (subjectId == null) return ResponseEntity.badRequest().build();
        Objects.requireNonNull(subjectId);
        return subjectRepository.findById(subjectId).map(subject -> {
            try {
                if (payload.containsKey("name"))
                    subject.setName((String) payload.get("name"));
                if (payload.containsKey("code"))
                    subject.setCode((String) payload.get("code"));
                if (payload.containsKey("credits"))
                    subject.setCredits((Integer) payload.get("credits"));
                if (payload.containsKey("year"))
                    subject.setYear((Integer) payload.get("year"));
                if (payload.containsKey("semester"))
                    subject.setSemester((String) payload.get("semester"));
                if (payload.containsKey("evaluationType"))
                    subject.setEvaluationType((String) payload.get("evaluationType"));
                if (payload.containsKey("zapocetPercent"))
                    subject.setZapocetPercent((String) payload.get("zapocetPercent"));
                if (payload.containsKey("examPercent"))
                    subject.setExamPercent((String) payload.get("examPercent"));

                if (payload.containsKey("programId")) {
                    Object pObj = payload.get("programId");
                    if (!(pObj instanceof String)) return ResponseEntity.badRequest().body(Map.of("error","programId must be a UUID string"));
                    UUID programId;
                    try { programId = UUID.fromString((String) pObj); } catch (IllegalArgumentException ex) { return ResponseEntity.badRequest().body(Map.of("error","Invalid programId")); }
                    Objects.requireNonNull(programId);
                    Program program = programRepository.findById(programId)
                            .orElseThrow(() -> new IllegalArgumentException("Program not found"));
                    subject.setProgram(program);
                }

                if (payload.containsKey("facultyId")) {
                    Object fObj = payload.get("facultyId");
                    if (!(fObj instanceof String)) return ResponseEntity.badRequest().body(Map.of("error","facultyId must be a UUID string"));
                    UUID facultyId;
                    try { facultyId = UUID.fromString((String) fObj); } catch (IllegalArgumentException ex) { return ResponseEntity.badRequest().body(Map.of("error","Invalid facultyId")); }
                    Objects.requireNonNull(facultyId);
                    Faculty faculty = facultyRepository.findById(facultyId)
                            .orElseThrow(() -> new IllegalArgumentException("Faculty not found"));
                    subject.setFaculty(faculty);
                }

                Objects.requireNonNull(subject);
                subjectRepository.save(subject);
                return ResponseEntity.ok(subject);
            } catch (Exception e) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Failed to update subject",
                        "details", e.getMessage()
                ));
            }
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 DELETE subject
    // ======================================
    @DeleteMapping("/{subjectId}")
    public ResponseEntity<?> deleteSubject(@PathVariable UUID subjectId) {
        if (subjectId == null) return ResponseEntity.badRequest().body(Map.of("error","subjectId is required"));
        Objects.requireNonNull(subjectId);
        return subjectRepository.findById(subjectId).map(subject -> {
            try {
                Objects.requireNonNull(subject);
                subjectRepository.delete(subject);
                return ResponseEntity.ok(Map.of("message", "Subject deleted successfully"));
            } catch (Exception e) {
                return ResponseEntity.internalServerError().body(Map.of(
                        "error", "Failed to delete subject",
                        "details", e.getMessage()
                ));
            }
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 ASSIGN TEACHERS to subject
    // NEW FORMAT: [{teacherId, role}, ...]
    // ======================================
    @PostMapping("/{subjectId}/teachers")
    @Transactional
    public ResponseEntity<?> assignTeachers(@PathVariable UUID subjectId, @RequestBody List<Map<String, String>> payload) {
        if (subjectId == null) return ResponseEntity.badRequest().body(Map.of("error","subjectId is required"));
        Objects.requireNonNull(subjectId);
        logger.debug("Received teacher assignment request for subject: {}", subjectId);
        logger.debug("Payload (NEW FORMAT): {}", payload);

        return subjectRepository.findById(subjectId).map(subject -> {
            try {
                logger.debug("Subject found: {}", subject.getName());
                // Delete existing teacher assignments
                logger.debug("Deleting existing teacher assignments...");
                subjectTeacherRepository.deleteByIdSubjectId(subjectId);
                logger.debug("Existing assignments deleted");

                // determine current in-progress period (if any)
                Period currentPeriod = null;
                try {
                    currentPeriod = periodRepository.findByInProgressTrueOrderByCreatedAtDesc().stream().findFirst().orElse(null);
                    if (currentPeriod == null) {
                        currentPeriod = periodRepository.findAll().stream().findFirst().orElse(null);
                    }
                } catch (Exception ignored) {}

                // Process each teacher assignment
                List<Map<String, String>> assignments = payload == null ? Collections.emptyList() : payload;
                for (Map<String, String> assignment : assignments) {
                    String teacherIdStr = assignment.get("teacherId");
                    String role = assignment.get("role");
                    logger.debug("Adding teacher: {} with role: {}", teacherIdStr, role);
                    if (teacherIdStr == null) return ResponseEntity.badRequest().body(Map.of("error","teacherId is required in payload"));
                    UUID teacherId;
                    try { teacherId = UUID.fromString(teacherIdStr); } catch (IllegalArgumentException ex) { return ResponseEntity.badRequest().body(Map.of("error","Invalid teacherId: " + teacherIdStr)); }
                    Objects.requireNonNull(teacherId);
                    Teacher teacher = teacherRepository.findById(teacherId)
                            .orElseThrow(() -> new IllegalArgumentException("Teacher not found: " + teacherIdStr));
                    SubjectTeacher st = new SubjectTeacher(subject, teacher, role, currentPeriod);
                    subjectTeacherRepository.save(st);
                    logger.debug("Teacher added successfully with role: {}", role);
                }

                logger.debug("All teachers assigned successfully! Total: {}", assignments.size());
                return ResponseEntity.ok(Map.of("message", "Teachers assigned successfully", "count", assignments.size()));
            } catch (Exception e) {
                logger.error("Error assigning teachers: {}", e.getMessage(), e);
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Failed to assign teachers",
                        "details", e.getMessage()
                ));
            }
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 GET TEACHERS for subject
    // ======================================
    @GetMapping("/{subjectId}/teachers")
    public ResponseEntity<?> getSubjectTeachers(@PathVariable UUID subjectId) {
        try {
            List<SubjectTeacher> relations = subjectTeacherRepository.findByIdSubjectId(subjectId);
            Teacher leader = null;
            List<Teacher> lecturers = new ArrayList<>();
            List<Teacher> tutors = new ArrayList<>();
            if (relations != null) {
                for (SubjectTeacher st : relations) {
                    if (st == null) continue;
                    switch (st.getRole()) {
                        case "leader":
                            leader = st.getTeacher();
                            break;
                        case "lecturer":
                            if (st.getTeacher() != null) lecturers.add(st.getTeacher());
                            break;
                        case "tutor":
                            if (st.getTeacher() != null) tutors.add(st.getTeacher());
                            break;
                    }
                }
            }
            Map<String, Object> result = new HashMap<>();
            result.put("veduci", leader);
            result.put("lecturers", lecturers);
            result.put("tutors", tutors);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to get teachers",
                    "details", e.getMessage()
            ));
        }
    }
}
