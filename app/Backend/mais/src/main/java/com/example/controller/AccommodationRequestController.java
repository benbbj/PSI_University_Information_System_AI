package com.example.controller;

import com.example.entity.*;
import com.example.repository.*;
import com.example.service.AccommodationService;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/accommodation/requests")
public class AccommodationRequestController {

    @Autowired
    private AccommodationRequestRepository requestRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private PeriodRepository periodRepository;

    @Autowired
    private AccommodationUnitRepository unitRepository;

    @Autowired
    private com.example.repository.AccommodationAssignmentRepository assignmentRepository;

    @Autowired
    private AccommodationService accommodationService;

    // Create a request (student)
    @PostMapping
    public ResponseEntity<?> create(@RequestBody CreateRequestDto dto) {
        // Prefer authenticated student instead of trusting client-provided studentId
        var auth = org.springframework.security.core.context.SecurityContextHolder.getContext().getAuthentication();
        if (auth == null || auth.getPrincipal() == null || !(auth.getPrincipal() instanceof String)) {
            return ResponseEntity.status(401).body("unauthenticated");
        }
        String email = (String) auth.getPrincipal();
        var userOpt = userRepository.findByEmail(email);
        if (userOpt.isEmpty()) return ResponseEntity.status(401).body("user not found");
        var studentOpt = studentRepository.findByUser_UserId(userOpt.get().getUserId());
        if (studentOpt.isEmpty()) return ResponseEntity.badRequest().body("student profile not found");
        if (dto == null) return ResponseEntity.badRequest().body("missing request body");
        if (dto.periodId == null) return ResponseEntity.badRequest().body("periodId is required");

        java.util.UUID periodId = java.util.Objects.requireNonNull(dto.periodId, "periodId");
        java.util.Optional<Period> p = periodRepository.findById(periodId);
        if (p.isEmpty()) return ResponseEntity.badRequest().body("period not found");

        java.util.UUID studentId = studentOpt.get().getStudentId();
        // Check for existing request for same student+period
        var existing = requestRepository.findByStudent_StudentIdAndPeriod_PeriodId(studentId, dto.periodId);
        if (existing.isPresent()) {
            return ResponseEntity.status(409).body("accommodation request already exists for this period");
        }

        AccommodationRequest req = new AccommodationRequest();
        req.setStudent(studentOpt.get());
        req.setPeriod(p.get());
        req.setPreferredRoomType(dto.preferredRoomType);
        req.setNotes(dto.notes);
        req.setStatus(AccommodationRequest.Status.pending);
        try {
            requestRepository.save(req);
        } catch (org.springframework.dao.DataIntegrityViolationException ex) {
            return ResponseEntity.status(409).body("accommodation request already exists");
        }
        return ResponseEntity.ok(req);
    }

    // List requests for a student
    @GetMapping("/student/{studentId}")
    public ResponseEntity<?> listForStudent(@PathVariable java.util.UUID studentId) {
        if (studentId == null) return ResponseEntity.badRequest().build();
        java.util.List<AccommodationRequest> list = requestRepository.findAll().stream()
            .filter(r -> r.getStudent() != null && studentId.equals(r.getStudent().getStudentId()))
            .toList();
        return ResponseEntity.ok(list);
    }

    // List assignments for a student
    @GetMapping("/student/{studentId}/assignments")
    public ResponseEntity<?> assignmentsForStudent(@PathVariable java.util.UUID studentId) {
        if (studentId == null) return ResponseEntity.badRequest().build();
        java.util.List<com.example.entity.AccommodationAssignment> list = assignmentRepository.findAll().stream()
            .filter(a -> a.getStudent() != null && studentId.equals(a.getStudent().getStudentId()))
            .toList();
        return ResponseEntity.ok(list);
    }

    // Approve and assign (admin)
    @PostMapping("/{id}/approve")
    public ResponseEntity<?> approve(@PathVariable UUID id) {
        if (id == null) return ResponseEntity.badRequest().build();
        Optional<AccommodationRequest> r = requestRepository.findById(id);
        if (r.isEmpty()) return ResponseEntity.notFound().build();
        AccommodationAssignment assignment = accommodationService.approveRequest(r.get());
        if (assignment == null) return ResponseEntity.status(500).body("failed to create assignment");
        return ResponseEntity.ok(assignment);
    }

    public static class CreateRequestDto {
        public java.util.UUID studentId;
        public java.util.UUID periodId;
        public String preferredRoomType;
        public String notes;
    }
}
