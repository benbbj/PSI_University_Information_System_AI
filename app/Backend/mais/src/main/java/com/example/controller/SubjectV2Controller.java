package com.example.controller;

import com.example.entity.SubjectTeacher;
import com.example.entity.Teacher;
import com.example.repository.SubjectRepository;
import com.example.repository.TeacherRepository;
import com.example.repository.SubjectTeacherRepository;
import com.example.repository.PeriodRepository;
import com.example.entity.Period;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.Objects;
import java.util.UUID;

/**
 * Versioned subject endpoints to avoid interfering with existing admin paths.
 * Exposes authenticated endpoints under /api/v2/subjects/... for assigning and reading teachers.
 */
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RestController
@RequestMapping("/api/v2/subjects")
public class SubjectV2Controller {
    private static final Logger logger = LoggerFactory.getLogger(SubjectV2Controller.class);

    private final SubjectRepository subjectRepository;
    private final TeacherRepository teacherRepository;
    private final SubjectTeacherRepository subjectTeacherRepository;
    private final PeriodRepository periodRepository;

    public SubjectV2Controller(
            SubjectRepository subjectRepository,
            TeacherRepository teacherRepository,
            SubjectTeacherRepository subjectTeacherRepository,
            PeriodRepository periodRepository
    ) {
        this.subjectRepository = subjectRepository;
        this.teacherRepository = teacherRepository;
        this.subjectTeacherRepository = subjectTeacherRepository;
        this.periodRepository = periodRepository;
    }

    // POST /api/v2/subjects/{subjectId}/teachers - assign teachers (authenticated)
    @PostMapping("/{subjectId}/teachers")
    @Transactional
    public ResponseEntity<?> assignTeachersV2(@PathVariable UUID subjectId, @RequestBody List<Map<String, String>> payload) {
        if (subjectId == null) return ResponseEntity.badRequest().body(Map.of("error","subjectId is required"));
        Objects.requireNonNull(subjectId);
        logger.info("[v2] Received teacher assignment request for subject: {}", subjectId);

        return subjectRepository.findById(subjectId).map(subject -> {
            try {
                // Delete existing teacher assignments
                subjectTeacherRepository.deleteByIdSubjectId(subjectId);

                List<Map<String, String>> assignments = payload == null ? Collections.emptyList() : payload;
                // determine current in-progress period (if any)
                Period currentPeriod = null;
                try {
                    currentPeriod = periodRepository.findByInProgressTrueOrderByCreatedAtDesc().stream().findFirst().orElse(null);
                    if (currentPeriod == null) {
                        // fallback to any existing period if no in-progress one is set
                        currentPeriod = periodRepository.findAll().stream().findFirst().orElse(null);
                    }
                } catch (Exception ignored) {}

                for (Map<String, String> assignment : assignments) {
                    String teacherIdStr = assignment.get("teacherId");
                    String role = assignment.get("role");
                    logger.info("[v2] Adding teacher: {} with role: {}", teacherIdStr, role);
                    if (teacherIdStr == null) return ResponseEntity.badRequest().body(Map.of("error","teacherId is required in payload"));
                    UUID teacherId;
                    try { teacherId = UUID.fromString(teacherIdStr); } catch (IllegalArgumentException ex) { return ResponseEntity.badRequest().body(Map.of("error","Invalid teacherId: " + teacherIdStr)); }
                    Objects.requireNonNull(teacherId);
                    Teacher teacher = teacherRepository.findById(teacherId)
                            .orElseThrow(() -> new IllegalArgumentException("Teacher not found: " + teacherIdStr));
                    SubjectTeacher st = new SubjectTeacher(subject, teacher, role, currentPeriod);
                    subjectTeacherRepository.save(st);
                }

                return ResponseEntity.ok(Map.of("message","Teachers assigned successfully","count", assignments.size()));
            } catch (Exception e) {
                logger.error("[v2] Error assigning teachers: {}", e.getMessage(), e);
                return ResponseEntity.badRequest().body(Map.of("error","Failed to assign teachers","details", e.getMessage()));
            }
        }).orElse(ResponseEntity.notFound().build());
    }

    // GET assigned teachers
    @GetMapping("/{subjectId}/teachers")
    public ResponseEntity<?> getSubjectTeachersV2(@PathVariable UUID subjectId) {
        try {
            List<SubjectTeacher> relations = subjectTeacherRepository.findByIdSubjectId(subjectId);
            Teacher leader = null;
            List<Teacher> lecturers = new ArrayList<>();
            List<Teacher> tutors = new ArrayList<>();
            if (relations != null) {
                for (SubjectTeacher st : relations) {
                    if (st == null) continue;
                    String role = st.getRole();
                    if ("leader".equals(role)) {
                        leader = st.getTeacher();
                    } else if ("lecturer".equals(role)) {
                        if (st.getTeacher() != null) lecturers.add(st.getTeacher());
                    } else if ("tutor".equals(role)) {
                        if (st.getTeacher() != null) tutors.add(st.getTeacher());
                    }
                }
            }
            Map<String, Object> result = new HashMap<>();
            result.put("veduci", leader);
            result.put("lecturers", lecturers);
            result.put("tutors", tutors);
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("[v2] Failed to get teachers: {}", e.getMessage(), e);
            return ResponseEntity.badRequest().body(Map.of("error","Failed to get teachers","details", e.getMessage()));
        }
    }
}
