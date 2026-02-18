package com.example.controller;

import com.example.entity.Actuality;
import com.example.repository.ActualityRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@RestController
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RequestMapping("/admin/actuality")
public class ActualityController {

    @Autowired
    private ActualityRepository actualityRepo;
    private static final Logger logger = LoggerFactory.getLogger(ActualityController.class);

    // ===============================
    // CREATE ACTUALITY
    // ===============================
    @PostMapping
    public ResponseEntity<?> createActuality(@RequestBody Map<String, Object> payload) {
        if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "missing body"));
        try {
            String title = (String) payload.get("title");
            String content = (String) payload.get("content");
            String target = (String) payload.get("target");

            if (title == null || title.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Title is required"));
            }
            if (content == null || content.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Content is required"));
            }
            if (target == null || !Arrays.asList("student", "teacher", "both").contains(target)) {
                return ResponseEntity.badRequest().body(Map.of("error", "Invalid target. Must be 'student', 'teacher', or 'both'"));
            }

            Actuality actuality = new Actuality();
            actuality.setTitle(title);
            actuality.setContent(content);
            actuality.setTarget(target);
            actuality.setDatePublished(LocalDate.now());
            actuality.setCreatedAt(LocalDateTime.now());
            actuality.setUpdatedAt(LocalDateTime.now());
            actuality.setIsActive(true);

            actualityRepo.save(actuality);
            return ResponseEntity.ok(Map.of(
                    "message", "Actuality created successfully",
                    "actuality_id", actuality.getId()
            ));
        } catch (Exception e) {
            logger.error("Failed to create actuality", e);
            return ResponseEntity.internalServerError().body(Map.of(
                "error", "Failed to create actuality",
                "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // GET ALL ACTUALITIES
    // ===============================
    @GetMapping
    public ResponseEntity<?> getAllActualities(@RequestParam(required = false) String target) {
        try {
            List<Actuality> actualities;
            
            if (target != null && !target.isEmpty()) {
                // Filter by target (student, teacher, or both)
                List<String> targets = Arrays.asList(target, "both");
                actualities = actualityRepo.findByTargetInAndIsActiveTrueOrderByDatePublishedDesc(targets);
            } else {
                // Get all active actualities
                actualities = actualityRepo.findByIsActiveTrueOrderByDatePublishedDesc();
            }
            
            return ResponseEntity.ok(actualities);
        } catch (Exception e) {
            logger.error("Failed to fetch actualities", e);
            return ResponseEntity.internalServerError().body(Map.of(
                "error", "Failed to fetch actualities",
                "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // GET ACTUALITY BY ID
    // ===============================
    @GetMapping("/{id}")
    public ResponseEntity<?> getActualityById(@PathVariable UUID id) {
        try {
            if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "id is required"));
            UUID idNonNull = java.util.Objects.requireNonNull(id);
            Optional<Actuality> actuality = actualityRepo.findById(idNonNull);
            if (actuality.isPresent()) {
                return ResponseEntity.ok(actuality.get());
            } else {
                return ResponseEntity.status(404).body(Map.of("error", "Actuality not found"));
            }
        } catch (Exception e) {
            logger.error("Failed to fetch actuality", e);
            return ResponseEntity.internalServerError().body(Map.of(
                "error", "Failed to fetch actuality",
                "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // UPDATE ACTUALITY
    // ===============================
    @PutMapping("/{id}")
    public ResponseEntity<?> updateActuality(@PathVariable UUID id, @RequestBody Map<String, Object> payload) {
        try {
            if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "id is required"));
            if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "missing body"));
            UUID idNonNull = java.util.Objects.requireNonNull(id);
            Optional<Actuality> existing = actualityRepo.findById(idNonNull);
            if (existing.isEmpty()) {
                return ResponseEntity.status(404).body(Map.of("error", "Actuality not found"));
            }

            Actuality actuality = existing.get();

            if (payload.containsKey("title")) {
                actuality.setTitle((String) payload.get("title"));
            }
            if (payload.containsKey("content")) {
                actuality.setContent((String) payload.get("content"));
            }
            if (payload.containsKey("target")) {
                String target = (String) payload.get("target");
                if (!Arrays.asList("student", "teacher", "both").contains(target)) {
                    return ResponseEntity.badRequest().body(Map.of("error", "Invalid target"));
                }
                actuality.setTarget(target);
            }
            if (payload.containsKey("isActive")) {
                actuality.setIsActive((Boolean) payload.get("isActive"));
            }

            actuality.setUpdatedAt(LocalDateTime.now());
            actualityRepo.save(actuality);

            return ResponseEntity.ok(Map.of(
                    "message", "Actuality updated successfully",
                    "actuality", actuality
            ));
        } catch (Exception e) {
            logger.error("Failed to update actuality", e);
            return ResponseEntity.internalServerError().body(Map.of(
                "error", "Failed to update actuality",
                "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // DELETE ACTUALITY
    // ===============================
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteActuality(@PathVariable UUID id) {
        try {
            if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "id is required"));
            UUID idNonNull = java.util.Objects.requireNonNull(id);
            Optional<Actuality> existing = actualityRepo.findById(idNonNull);
            if (existing.isEmpty()) {
                return ResponseEntity.status(404).body(Map.of("error", "Actuality not found"));
            }

            actualityRepo.deleteById(id);
            return ResponseEntity.ok(Map.of("message", "Actuality deleted successfully"));
        } catch (Exception e) {
            logger.error("Failed to delete actuality", e);
            return ResponseEntity.internalServerError().body(Map.of(
                "error", "Failed to delete actuality",
                "details", e.getMessage()
            ));
        }
    }
}
