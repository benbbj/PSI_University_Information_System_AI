package com.example.controller;

import com.example.entity.Subject;
import com.example.entity.Teacher;
import com.example.entity.SubjectTeacher;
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
 * Public (authenticated) endpoints for subjects that frontend can call under /api/**
 * This mirrors the admin assignTeachers logic but is exposed under `/api/subjects`.
 * Security: `/api/**` is configured as authenticated in SecurityConfig so callers must be logged in.
 */
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RestController
@RequestMapping("/api/subjects")
public class SubjectPublicController {

    private static final Logger logger = LoggerFactory.getLogger(SubjectPublicController.class);

    private final SubjectRepository subjectRepository;
    private final TeacherRepository teacherRepository;
    private final SubjectTeacherRepository subjectTeacherRepository;
    private final PeriodRepository periodRepository;

    public SubjectPublicController(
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

    // NEW: assign teachers for a subject (authenticated users) - same format as admin route
    @PostMapping("/{subjectId}/teachers")
    @Transactional
    public ResponseEntity<?> assignTeachersPublic(@PathVariable UUID subjectId, @RequestBody List<Map<String, String>> payload) {
        if (subjectId == null) return ResponseEntity.badRequest().body(Map.of("error","subjectId is required"));
        Objects.requireNonNull(subjectId);
        logger.debug("[public] Received teacher assignment request for subject: {}", subjectId);
        logger.debug("[public] Payload (NEW FORMAT): {}", payload);

        return subjectRepository.findById(subjectId).map(subject -> {
            try {
                logger.debug("[public] Subject found: {}", subject.getName());
                // Delete existing teacher assignments
                subjectTeacherRepository.deleteByIdSubjectId(subjectId);

                // determine current in-progress period (if any)
                Period currentPeriod = null;
                try {
                    currentPeriod = periodRepository.findByInProgressTrueOrderByCreatedAtDesc().stream().findFirst().orElse(null);
                    if (currentPeriod == null) {
                        currentPeriod = periodRepository.findAll().stream().findFirst().orElse(null);
                    }
                } catch (Exception ignored) {}

                List<Map<String, String>> assignments = payload == null ? Collections.emptyList() : payload;
                for (Map<String, String> assignment : assignments) {
                    String teacherIdStr = assignment.get("teacherId");
                    String role = assignment.get("role");
                    logger.debug("[public] Adding teacher: {} with role: {}", teacherIdStr, role);
                    if (teacherIdStr == null) return ResponseEntity.badRequest().body(Map.of("error","teacherId is required in payload"));
                    UUID teacherId;
                    try { teacherId = UUID.fromString(teacherIdStr); } catch (IllegalArgumentException ex) { return ResponseEntity.badRequest().body(Map.of("error","Invalid teacherId: " + teacherIdStr)); }
                    Objects.requireNonNull(teacherId);
                    Teacher teacher = teacherRepository.findById(teacherId)
                            .orElseThrow(() -> new IllegalArgumentException("Teacher not found: " + teacherIdStr));
                    SubjectTeacher st = new SubjectTeacher(subject, teacher, role, currentPeriod);
                    subjectTeacherRepository.save(st);
                    logger.debug("[public] Teacher added successfully with role: {}", role);
                }

                logger.debug("[public] All teachers assigned successfully! Total: {}", assignments.size());
                return ResponseEntity.ok(Map.of("message", "Teachers assigned successfully", "count", assignments.size()));
            } catch (Exception e) {
                logger.error("[public] Error assigning teachers: {}", e.getMessage(), e);
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Failed to assign teachers",
                        "details", e.getMessage()
                ));
            }
        }).orElse(ResponseEntity.notFound().build());
    }

    // GET assigned teachers for a subject (authenticated)
    @GetMapping("/{subjectId}/teachers")
    public ResponseEntity<?> getSubjectTeachersPublic(@PathVariable UUID subjectId) {
        try {
            List<SubjectTeacher> relations = subjectTeacherRepository.findByIdSubjectId(subjectId);
            com.example.entity.Teacher leader = null;
            List<com.example.entity.Teacher> lecturers = new ArrayList<>();
            List<com.example.entity.Teacher> tutors = new ArrayList<>();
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
            logger.error("[public] Failed to get teachers: {}", e.getMessage(), e);
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to get teachers",
                    "details", e.getMessage()
            ));
        }
    }
}
