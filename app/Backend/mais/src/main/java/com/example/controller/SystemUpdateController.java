package com.example.controller;

import com.example.entity.SystemUpdate;
import com.example.repository.SystemUpdateRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;
import java.util.Objects;

@RestController
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RequestMapping("/admin/system-update")
public class SystemUpdateController {

    @Autowired
    private SystemUpdateRepository systemUpdateRepo;
    private static final Logger logger = LoggerFactory.getLogger(SystemUpdateController.class);

    // ===============================
    // CREATE SYSTEM UPDATE
    // ===============================
    @PostMapping
    public ResponseEntity<?> createSystemUpdate(@RequestBody Map<String, Object> payload) {
        try {
            String version = Objects.toString(payload.get("version"), null);
            String description = Objects.toString(payload.get("description"), null);

            if (version == null || version.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Version is required"));
            }
            if (description == null || description.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Description is required"));
            }

            SystemUpdate update = new SystemUpdate();
            update.setVersion(version);
            update.setDescription(description);
            update.setDateReleased(LocalDate.now());
            update.setCreatedAt(LocalDateTime.now());
            update.setUpdatedAt(LocalDateTime.now());
            update.setIsVisible(true);

            systemUpdateRepo.save(update);
            return ResponseEntity.ok(Map.of(
                    "message", "System update created successfully",
                    "update_id", update.getId()
            ));
        } catch (Exception e) {
            logger.error("Failed to create system update", e);
            return ResponseEntity.internalServerError().body(Map.of(
                "error", "Failed to create system update",
                "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // GET ALL SYSTEM UPDATES
    // ===============================
    @GetMapping
    public ResponseEntity<?> getAllSystemUpdates() {
        try {
            List<SystemUpdate> updates = systemUpdateRepo.findByIsVisibleTrueOrderByDateReleasedDesc();
            return ResponseEntity.ok(updates);
        } catch (Exception e) {
            logger.error("Failed to fetch system updates", e);
            return ResponseEntity.internalServerError().body(Map.of(
                "error", "Failed to fetch system updates",
                "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // GET SYSTEM UPDATE BY ID
    // ===============================
    @GetMapping("/{id}")
    public ResponseEntity<?> getSystemUpdateById(@PathVariable UUID id) {
        try {
            if (id == null) return ResponseEntity.badRequest().body(Map.of("error","id is required"));
            Objects.requireNonNull(id);
            Optional<SystemUpdate> update = systemUpdateRepo.findById(id);
            if (update.isPresent()) {
                return ResponseEntity.ok(update.get());
            } else {
                return ResponseEntity.status(404).body(Map.of("error", "System update not found"));
            }
        } catch (Exception e) {
            logger.error("Failed to fetch system update", e);
            return ResponseEntity.internalServerError().body(Map.of(
                "error", "Failed to fetch system update",
                "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // UPDATE SYSTEM UPDATE
    // ===============================
    @PutMapping("/{id}")
    public ResponseEntity<?> updateSystemUpdate(@PathVariable UUID id, @RequestBody Map<String, Object> payload) {
        try {
            if (id == null) return ResponseEntity.badRequest().body(Map.of("error","id is required"));
            Objects.requireNonNull(id);
            Optional<SystemUpdate> existing = systemUpdateRepo.findById(id);
            if (!existing.isPresent()) {
                return ResponseEntity.status(404).body(Map.of("error", "System update not found"));
            }

            SystemUpdate update = existing.get();

            if (payload.containsKey("version") && payload.get("version") != null) {
                update.setVersion(payload.get("version").toString());
            }
            if (payload.containsKey("description") && payload.get("description") != null) {
                update.setDescription(payload.get("description").toString());
            }
            if (payload.containsKey("isVisible")) {
                Boolean vis = toBoolean(payload.get("isVisible"));
                if (vis != null) update.setIsVisible(vis);
            }

            update.setUpdatedAt(LocalDateTime.now());
            systemUpdateRepo.save(update);

            return ResponseEntity.ok(Map.of(
                    "message", "System update updated successfully",
                    "update", update
            ));
        } catch (Exception e) {
            logger.error("Failed to update system update", e);
            return ResponseEntity.internalServerError().body(Map.of(
                "error", "Failed to update system update",
                "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // DELETE SYSTEM UPDATE
    // ===============================
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteSystemUpdate(@PathVariable UUID id) {
        try {
            if (id == null) return ResponseEntity.badRequest().body(Map.of("error","id is required"));
            Objects.requireNonNull(id);
            Optional<SystemUpdate> existing = systemUpdateRepo.findById(id);
            if (!existing.isPresent()) {
                return ResponseEntity.status(404).body(Map.of("error", "System update not found"));
            }

            systemUpdateRepo.deleteById(id);
            return ResponseEntity.ok(Map.of("message", "System update deleted successfully"));
        } catch (Exception e) {
            logger.error("Failed to delete system update", e);
            return ResponseEntity.internalServerError().body(Map.of(
                "error", "Failed to delete system update",
                "details", e.getMessage()
            ));
        }
    }

    // Helper to safely convert various truthy/falsy payload values to Boolean
    private Boolean toBoolean(Object val) {
        if (val == null) return null;
        if (val instanceof Boolean) return (Boolean) val;
        String s = val.toString().trim().toLowerCase(Locale.ROOT);
        if (s.equals("true") || s.equals("1") || s.equals("yes")) return true;
        if (s.equals("false") || s.equals("0") || s.equals("no")) return false;
        return null;
    }
}
