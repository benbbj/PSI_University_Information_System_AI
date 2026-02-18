package com.example.controller;

import com.example.entity.*;
import com.example.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalTime;
import java.util.*;
import java.util.stream.Collectors;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/admin/final-exam-terms")
public class FinalExamTermController {

    private final FinalExamTermRepository termRepository;
    private final FinalExamTermEnrollmentRepository enrollmentRepository;
    private final SubjectRepository subjectRepository;
    private final TeacherRepository teacherRepository;
    private final RoomRepository roomRepository;
    private final PeriodRepository periodRepository;

    public FinalExamTermController(
            FinalExamTermRepository termRepository,
            FinalExamTermEnrollmentRepository enrollmentRepository,
            SubjectRepository subjectRepository,
            TeacherRepository teacherRepository,
            RoomRepository roomRepository,
            PeriodRepository periodRepository
    ) {
        this.termRepository = termRepository;
        this.enrollmentRepository = enrollmentRepository;
        this.subjectRepository = subjectRepository;
        this.teacherRepository = teacherRepository;
        this.roomRepository = roomRepository;
        this.periodRepository = periodRepository;
    }

    private static final Logger logger = LoggerFactory.getLogger(FinalExamTermController.class);

    // ======================================
    // 🔹 GET all final exam terms
    // ======================================
    @GetMapping
    public List<Map<String, Object>> getAllTerms() {
        return termRepository.findAll().stream()
                .map(this::convertToDtoWithEnrollmentCount)
                .collect(Collectors.toList());
    }

    // ======================================
    // 🔹 GET term by ID
    // ======================================
    @GetMapping("/{id}")
    public ResponseEntity<?> getTermById(@PathVariable UUID id) {
        if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing id"));
        Objects.requireNonNull(id);
        return termRepository.findById(id)
            .map(term -> ResponseEntity.ok(convertToDto(term)))
            .orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 GET terms for a subject (includes both active and inactive)
    // ======================================
    @GetMapping("/subject/{subjectId}")
    public List<Map<String, Object>> getTermsBySubject(@PathVariable UUID subjectId,
                                                       @RequestParam(name = "periodId", required = false) UUID periodId) {
        if (subjectId == null) return Collections.emptyList();
        Objects.requireNonNull(subjectId);

        List<FinalExamTerm> terms = termRepository.findBySubjectWithDetails(subjectId);

        if (periodId != null) {
            terms = terms.stream()
                    .filter(t -> t.getPeriod() != null && periodId.equals(t.getPeriod().getPeriodId()))
                    .collect(Collectors.toList());
        } else {
            // Default to active period: filter by active in-progress period if present
            List<com.example.entity.Period> active = periodRepository.findByInProgressTrueOrderByCreatedAtDesc();
            if (active != null && !active.isEmpty()) {
                UUID activePeriodId = active.get(0).getPeriodId();
                terms = terms.stream()
                        .filter(t -> t.getPeriod() != null && activePeriodId.equals(t.getPeriod().getPeriodId()))
                        .collect(Collectors.toList());
            }
        }

        return terms.stream()
                .map(this::convertToDtoWithEnrollmentCount)
                .collect(Collectors.toList());
    }

    // ======================================
    // 🔹 GET terms created by a teacher
    // ======================================
    @GetMapping("/teacher/{teacherId}")
    public List<Map<String, Object>> getTermsByTeacher(@PathVariable UUID teacherId) {
        if (teacherId == null) return Collections.emptyList();
        Objects.requireNonNull(teacherId);
        return termRepository.findActiveTermsByTeacher(teacherId).stream()
            .map(this::convertToDtoWithEnrollmentCount)
            .collect(Collectors.toList());
    }

    // ======================================
    // 🔹 GET upcoming terms for a subject
    // ======================================
    @GetMapping("/subject/{subjectId}/upcoming")
    public List<Map<String, Object>> getUpcomingTerms(@PathVariable UUID subjectId) {
        LocalDate today = LocalDate.now();
        if (subjectId == null) return Collections.emptyList();
        Objects.requireNonNull(subjectId);
        return termRepository.findUpcomingTermsBySubject(subjectId, today).stream()
            .map(this::convertToDtoWithEnrollmentCount)
            .collect(Collectors.toList());
    }

    // ======================================
    // 🔹 CREATE new final exam term
    // ======================================
    @PostMapping
    @Transactional
    public ResponseEntity<?> createTerm(@RequestBody Map<String, Object> payload) {
        try {
            if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing payload"));
            if (payload.get("subjectId") == null || payload.get("teacherId") == null)
            return ResponseEntity.badRequest().body(Map.of("error", "subjectId and teacherId are required"));

            UUID subjectId = UUID.fromString((String) payload.get("subjectId"));
            UUID teacherId = UUID.fromString((String) payload.get("teacherId"));
            Objects.requireNonNull(subjectId);
            Objects.requireNonNull(teacherId);

            Subject subject = subjectRepository.findById(subjectId)
                .orElseThrow(() -> new RuntimeException("Subject not found"));
            Teacher teacher = teacherRepository.findById(teacherId)
                .orElseThrow(() -> new RuntimeException("Teacher not found"));

            FinalExamTerm term = new FinalExamTerm();
            term.setSubject(subject);
            term.setTeacher(teacher);
            term.setExamDate(LocalDate.parse((String) payload.get("examDate")));
            term.setStartTime(LocalTime.parse((String) payload.get("startTime")));
            term.setEndTime(LocalTime.parse((String) payload.get("endTime")));
            term.setCapacity((Integer) payload.get("capacity"));
            
            if (payload.containsKey("roomId") && payload.get("roomId") != null) {
                UUID roomId = UUID.fromString((String) payload.get("roomId"));
                Objects.requireNonNull(roomId);
                roomRepository.findById(roomId).ifPresent(term::setRoom);
            }
            
            if (payload.containsKey("additionalInfo")) {
                term.setAdditionalInfo((String) payload.get("additionalInfo"));
            }

            // Assign period: prefer provided periodId, otherwise use current in-progress period
            if (payload.containsKey("periodId") && payload.get("periodId") != null) {
                try {
                    UUID pId = UUID.fromString((String) payload.get("periodId"));
                    periodRepository.findById(pId).ifPresent(term::setPeriod);
                } catch (Exception ex) {
                    // ignore invalid periodId, fallback to active
                }
            }
            if (term.getPeriod() == null) {
                List<com.example.entity.Period> active = periodRepository.findByInProgressTrueOrderByCreatedAtDesc();
                if (active != null && !active.isEmpty()) {
                    term.setPeriod(active.get(0));
                }
            }

            FinalExamTerm saved = termRepository.save(term);
            return ResponseEntity.ok(convertToDto(saved));
        } catch (Exception e) {
            logger.error("Failed to create final exam term", e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 UPDATE final exam term
    // ======================================
    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<?> updateTerm(@PathVariable UUID id, @RequestBody Map<String, Object> payload) {
        if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing id"));
        Objects.requireNonNull(id);
        if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing payload"));

        return termRepository.findById(id).map(term -> {
            Objects.requireNonNull(term);
            try {
                if (payload.containsKey("examDate")) {
                    term.setExamDate(LocalDate.parse((String) payload.get("examDate")));
                }
                if (payload.containsKey("startTime")) {
                    term.setStartTime(LocalTime.parse((String) payload.get("startTime")));
                }
                if (payload.containsKey("endTime")) {
                    term.setEndTime(LocalTime.parse((String) payload.get("endTime")));
                }
                if (payload.containsKey("capacity")) {
                    term.setCapacity((Integer) payload.get("capacity"));
                }
                if (payload.containsKey("roomId")) {
                    String roomIdStr = (String) payload.get("roomId");
                    if (roomIdStr != null && !roomIdStr.isEmpty()) {
                            UUID roomId = UUID.fromString(roomIdStr);
                            Objects.requireNonNull(roomId);
                            roomRepository.findById(roomId).ifPresent(term::setRoom);
                    } else {
                        term.setRoom(null);
                    }
                }
                if (payload.containsKey("additionalInfo")) {
                    term.setAdditionalInfo((String) payload.get("additionalInfo"));
                }
                if (payload.containsKey("isActive")) {
                    term.setActive((Boolean) payload.get("isActive"));
                }

                FinalExamTerm saved = termRepository.save(term);
                return ResponseEntity.ok(convertToDto(saved));
            } catch (Exception e) {
                logger.error("Failed to update final exam term", e);
                return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
            }
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 DELETE final exam term
    // ======================================
    @DeleteMapping("/{id}")
    @Transactional
    public ResponseEntity<?> deleteTerm(@PathVariable UUID id) {
        if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing id"));
        Objects.requireNonNull(id);
        return termRepository.findById(id).map(term -> {
            Objects.requireNonNull(term);
            termRepository.delete(term);
            return ResponseEntity.ok(Map.of("message", "Term deleted successfully"));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 DEACTIVATE term (soft delete)
    // ======================================
    @PutMapping("/{id}/deactivate")
    @Transactional
    public ResponseEntity<?> deactivateTerm(@PathVariable UUID id) {
        if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing id"));
        Objects.requireNonNull(id);
        return termRepository.findById(id).map(term -> {
            Objects.requireNonNull(term);
            term.setActive(false);
            termRepository.save(term);
            return ResponseEntity.ok(Map.of("message", "Term deactivated successfully"));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 ACTIVATE term
    // ======================================
    @PutMapping("/{id}/activate")
    @Transactional
    public ResponseEntity<?> activateTerm(@PathVariable UUID id) {
        if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing id"));
        Objects.requireNonNull(id);
        return termRepository.findById(id).map(term -> {
            Objects.requireNonNull(term);
            term.setActive(true);
            termRepository.save(term);
            return ResponseEntity.ok(Map.of("message", "Term activated successfully"));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // Helper: Convert entity to DTO
    // ======================================
    private Map<String, Object> convertToDto(FinalExamTerm term) {
        Map<String, Object> dto = new HashMap<>();
        dto.put("termId", term.getTermId() != null ? term.getTermId().toString() : null);
        dto.put("examDate", term.getExamDate() != null ? term.getExamDate().toString() : null);
        dto.put("startTime", term.getStartTime() != null ? term.getStartTime().toString() : null);
        dto.put("endTime", term.getEndTime() != null ? term.getEndTime().toString() : null);
        dto.put("capacity", term.getCapacity());
        dto.put("additionalInfo", term.getAdditionalInfo());
        dto.put("isActive", term.isActive());
        dto.put("createdAt", term.getCreatedAt() != null ? term.getCreatedAt().toString() : null);

        if (term.getSubject() != null) {
            Map<String, Object> subject = new HashMap<>();
            subject.put("subjectId", term.getSubject().getSubjectId() != null ? term.getSubject().getSubjectId().toString() : null);
            subject.put("name", term.getSubject().getName());
            subject.put("code", term.getSubject().getCode());
            subject.put("examPercent", term.getSubject().getExamPercent());
            subject.put("zapocetPercent", term.getSubject().getZapocetPercent());
            dto.put("subject", subject);
        }

        if (term.getTeacher() != null) {
            Map<String, Object> teacher = new HashMap<>();
            teacher.put("teacherId", term.getTeacher().getTeacherId() != null ? term.getTeacher().getTeacherId().toString() : null);
            teacher.put("name", term.getTeacher().getName());
            dto.put("teacher", teacher);
        }

        if (term.getRoom() != null) {
            Map<String, Object> room = new HashMap<>();
            room.put("roomId", term.getRoom().getRoomId() != null ? term.getRoom().getRoomId().toString() : null);
            room.put("name", term.getRoom().getName());
            dto.put("room", room);
        }

        return dto;
    }

    // Convert to DTO with enrollment count
    private Map<String, Object> convertToDtoWithEnrollmentCount(FinalExamTerm term) {
        Map<String, Object> dto = convertToDto(term);
        Objects.requireNonNull(term.getTermId());
        long enrolledCount = enrollmentRepository.countEnrolledByTerm(term.getTermId());
        dto.put("enrolledCount", enrolledCount);
        dto.put("availableSpots", term.getCapacity() - enrolledCount);
        return dto;
    }
}
