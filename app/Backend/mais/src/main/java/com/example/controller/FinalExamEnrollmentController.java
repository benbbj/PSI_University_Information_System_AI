package com.example.controller;

import com.example.entity.*;
import com.example.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.stream.Collectors;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/admin/final-exam-enrollments")
public class FinalExamEnrollmentController {

    private final FinalExamTermEnrollmentRepository enrollmentRepository;
    private final FinalExamTermRepository termRepository;
    private final StudentRepository studentRepository;

    public FinalExamEnrollmentController(
            FinalExamTermEnrollmentRepository enrollmentRepository,
            FinalExamTermRepository termRepository,
            StudentRepository studentRepository
    ) {
        this.enrollmentRepository = enrollmentRepository;
        this.termRepository = termRepository;
        this.studentRepository = studentRepository;
    }

    private static final Logger logger = LoggerFactory.getLogger(FinalExamEnrollmentController.class);

    // ======================================
    // 🔹 GET all enrollments for a term
    // ======================================
    @GetMapping("/term/{termId}")
    public List<Map<String, Object>> getEnrollmentsByTerm(@PathVariable UUID termId) {
        if (termId == null) return Collections.emptyList();
        Objects.requireNonNull(termId);
        return enrollmentRepository.findByTermWithStudents(termId).stream()
            .map(this::convertToDto)
            .collect(Collectors.toList());
    }

    // ======================================
    // 🔹 GET all enrollments for a student
    // ======================================
    @GetMapping("/student/{studentId}")
    public List<Map<String, Object>> getEnrollmentsByStudent(@PathVariable UUID studentId) {
        if (studentId == null) return Collections.emptyList();
        Objects.requireNonNull(studentId);
        return enrollmentRepository.findByStudent_StudentId(studentId).stream()
            .map(this::convertToDto)
            .collect(Collectors.toList());
    }

    // ======================================
    // 🔹 ENROLL student in a term
    // ======================================
    @PostMapping("/enroll")
    @Transactional
    public ResponseEntity<?> enrollStudent(@RequestBody Map<String, String> payload) {
        try {
            if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing payload"));
            if (payload.get("termId") == null || payload.get("studentId") == null)
                return ResponseEntity.badRequest().body(Map.of("error", "termId and studentId are required"));

            UUID termId = UUID.fromString(payload.get("termId"));
            UUID studentId = UUID.fromString(payload.get("studentId"));
            Objects.requireNonNull(termId);
            Objects.requireNonNull(studentId);

            // Check if already enrolled
            Optional<FinalExamTermEnrollment> existing = 
                enrollmentRepository.findByTerm_TermIdAndStudent_StudentId(termId, studentId);
            
            if (existing.isPresent()) {
                if ("enrolled".equals(existing.get().getStatus())) {
                    return ResponseEntity.badRequest()
                            .body(Map.of("error", "Student is already enrolled in this term"));
                } else {
                    // Reactivate enrollment
                    FinalExamTermEnrollment enrollment = existing.get();
                    enrollment.setStatus("enrolled");
                    enrollmentRepository.save(enrollment);
                    return ResponseEntity.ok(Map.of("message", "Enrollment reactivated"));
                }
            }

            // Check capacity
                FinalExamTerm term = termRepository.findById(termId)
                    .orElseThrow(() -> new RuntimeException("Term not found"));
            
            long enrolledCount = enrollmentRepository.countEnrolledByTerm(termId);
            if (enrolledCount >= term.getCapacity()) {
                return ResponseEntity.badRequest()
                        .body(Map.of("error", "Term is full"));
            }

            // Create enrollment
                Student student = studentRepository.findById(studentId)
                    .orElseThrow(() -> new RuntimeException("Student not found"));

            FinalExamTermEnrollment enrollment = new FinalExamTermEnrollment();
            enrollment.setTerm(term);
            enrollment.setStudent(student);
            enrollment.setStatus("enrolled");

            FinalExamTermEnrollment saved = enrollmentRepository.save(enrollment);
            return ResponseEntity.ok(convertToDto(saved));
        } catch (Exception e) {
            logger.error("Failed to enroll student to final exam term", e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 CANCEL enrollment
    // ======================================
    @PostMapping("/cancel")
    @Transactional
    public ResponseEntity<?> cancelEnrollment(@RequestBody Map<String, String> payload) {
        try {
            if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing payload"));
            if (payload.get("termId") == null || payload.get("studentId") == null)
                return ResponseEntity.badRequest().body(Map.of("error", "termId and studentId are required"));

            UUID termId = UUID.fromString(payload.get("termId"));
            UUID studentId = UUID.fromString(payload.get("studentId"));
            Objects.requireNonNull(termId);
            Objects.requireNonNull(studentId);

            return enrollmentRepository.findByTerm_TermIdAndStudent_StudentId(termId, studentId)
                    .map(enrollment -> {
                        enrollment.setStatus("cancelled");
                        enrollmentRepository.save(enrollment);
                        return ResponseEntity.ok(Map.of("message", "Enrollment cancelled"));
                    })
                    .orElse(ResponseEntity.notFound().build());
        } catch (Exception e) {
            logger.error("Failed to cancel final exam enrollment", e);
            return ResponseEntity.badRequest().body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 DELETE enrollment
    // ======================================
    @DeleteMapping("/{enrollmentId}")
    @Transactional
    public ResponseEntity<?> deleteEnrollment(@PathVariable UUID enrollmentId) {
        if (enrollmentId == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing enrollmentId"));
        Objects.requireNonNull(enrollmentId);
        return enrollmentRepository.findById(enrollmentId).map(enrollment -> {
            Objects.requireNonNull(enrollment);
            enrollmentRepository.delete(enrollment);
            return ResponseEntity.ok(Map.of("message", "Enrollment deleted"));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 MARK enrollment as completed
    // ======================================
    @PutMapping("/{enrollmentId}/complete")
    @Transactional
    public ResponseEntity<?> completeEnrollment(@PathVariable UUID enrollmentId) {
        if (enrollmentId == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing enrollmentId"));
        Objects.requireNonNull(enrollmentId);
        return enrollmentRepository.findById(enrollmentId).map(enrollment -> {
            enrollment.setStatus("completed");
            enrollmentRepository.save(enrollment);
            return ResponseEntity.ok(Map.of("message", "Enrollment marked as completed"));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // Helper: Convert entity to DTO
    // ======================================
    private Map<String, Object> convertToDto(FinalExamTermEnrollment enrollment) {
        Map<String, Object> dto = new HashMap<>();
        dto.put("enrollmentId", enrollment.getEnrollmentId() != null ? enrollment.getEnrollmentId().toString() : null);
        dto.put("status", enrollment.getStatus());
        dto.put("enrolledAt", enrollment.getEnrolledAt() != null ? enrollment.getEnrolledAt().toString() : null);

        if (enrollment.getTerm() != null) {
            FinalExamTerm term = enrollment.getTerm();
            Map<String, Object> termDto = new HashMap<>();
            termDto.put("termId", term.getTermId() != null ? term.getTermId().toString() : null);
            termDto.put("examDate", term.getExamDate() != null ? term.getExamDate().toString() : null);
            termDto.put("startTime", term.getStartTime() != null ? term.getStartTime().toString() : null);
            termDto.put("endTime", term.getEndTime() != null ? term.getEndTime().toString() : null);
            
            if (term.getSubject() != null) {
                Map<String, Object> subject = new HashMap<>();
                subject.put("subjectId", term.getSubject().getSubjectId() != null ? term.getSubject().getSubjectId().toString() : null);
                subject.put("name", term.getSubject().getName());
                subject.put("code", term.getSubject().getCode());
                termDto.put("subject", subject);
            }
            
            if (term.getRoom() != null) {
                Map<String, Object> room = new HashMap<>();
                room.put("roomId", term.getRoom().getRoomId() != null ? term.getRoom().getRoomId().toString() : null);
                room.put("name", term.getRoom().getName());
                termDto.put("room", room);
            }
            
            dto.put("term", termDto);
        }

        if (enrollment.getStudent() != null) {
            Map<String, Object> student = new HashMap<>();
            student.put("studentId", enrollment.getStudent().getStudentId() != null ? enrollment.getStudent().getStudentId().toString() : null);
            student.put("name", enrollment.getStudent().getName());
            student.put("studentNumber", enrollment.getStudent().getStudentNumber());
            dto.put("student", student);
        }

        return dto;
    }
}
