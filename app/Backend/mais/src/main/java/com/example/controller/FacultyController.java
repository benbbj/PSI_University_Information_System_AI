package com.example.controller;

import com.example.entity.Faculty;
import com.example.entity.Teacher;
import com.example.repository.FacultyRepository;
import com.example.repository.TeacherRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RequestMapping("/api/faculty")
public class FacultyController {

    @Autowired
    private FacultyRepository facultyRepo;

    @Autowired
    private TeacherRepository teacherRepo;

    private static final Logger logger = LoggerFactory.getLogger(FacultyController.class);

    // ===============================
    // CREATE FACULTY
    // ===============================
    @PostMapping
    public ResponseEntity<?> createFaculty(@RequestBody Map<String, Object> payload) {
        try {
            if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing payload"));
            String name = (String) payload.get("name");
            String abbreviation = (String) payload.get("abbreviation");
            if (name == null || name.isBlank()) {
                return ResponseEntity.badRequest().body(Map.of("error", "Faculty name is required"));
            }

            // Check for duplicate faculty name
            Optional<Faculty> existingFaculty = facultyRepo.findByName(name);
            if (existingFaculty.isPresent()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Fakulta s týmto názvom už existuje",
                        "details", "Faculty with name '" + name + "' already exists"
                ));
            }

            Faculty faculty = new Faculty();
            faculty.setName(name);
            faculty.setAbbreviation(abbreviation);
            faculty.setDescription((String) payload.get("description"));
            faculty.setCreatedAt(LocalDateTime.now());
            faculty.setUpdatedAt(LocalDateTime.now());

            // Optional dean (teacher)
            Object dekanIdRaw = payload.get("dekan_id");
            if (dekanIdRaw != null) {
                UUID dekanId = UUID.fromString(dekanIdRaw.toString());
                Objects.requireNonNull(dekanId);
                Teacher dekan = teacherRepo.findById(dekanId)
                        .orElseThrow(() -> new RuntimeException("Teacher (dekan) not found"));
                faculty.setDekan(dekan);
            }

            facultyRepo.save(faculty);
            return ResponseEntity.ok(Map.of(
                    "message", "Faculty created successfully",
                    "faculty_id", faculty.getFacultyId()
            ));
        } catch (Exception e) {
            logger.error("Failed to create faculty", e);
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to create faculty",
                    "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // GET ALL FACULTIES
    // ===============================
    @GetMapping
    public ResponseEntity<?> getAllFaculties() {
        try {
            List<Faculty> faculties = facultyRepo.findAll();
            return ResponseEntity.ok(faculties);
        } catch (Exception e) {
            logger.error("Failed to fetch faculties", e);
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to fetch faculties",
                    "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // GET FACULTY BY ID
    // ===============================
    @GetMapping("/{id}")
    public ResponseEntity<?> getFacultyById(@PathVariable UUID id) {
        try {
            if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing id"));
            Faculty faculty = facultyRepo.findById(id)
                    .orElseThrow(() -> new RuntimeException("Faculty not found"));
            return ResponseEntity.ok(faculty);
        } catch (Exception e) {
            logger.error("Failed to get faculty by id", e);
            return ResponseEntity.status(404).body(Map.of(
                "error", "Faculty not found",
                "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // UPDATE FACULTY
    // ===============================
    @PutMapping("/{id}")
    public ResponseEntity<?> updateFaculty(@PathVariable UUID id, @RequestBody Map<String, Object> payload) {
        try {
            if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing id"));
            if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing payload"));
            Faculty faculty = facultyRepo.findById(id)
                    .orElseThrow(() -> new RuntimeException("Faculty not found"));

            if (payload.get("name") != null) {
                String newName = (String) payload.get("name");
                // Check for duplicate name if name is being changed
                if (!newName.equals(faculty.getName())) {
                    Optional<Faculty> existingFaculty = facultyRepo.findByName(newName);
                    if (existingFaculty.isPresent() && !existingFaculty.get().getFacultyId().equals(id)) {
                        return ResponseEntity.badRequest().body(Map.of(
                                "error", "Fakulta s týmto názvom už existuje",
                                "details", "Faculty with name '" + newName + "' already exists"
                        ));
                    }
                }
                faculty.setName(newName);
            }

            if (payload.get("description") != null)
                faculty.setDescription((String) payload.get("description"));

            // Optional update dean
            Object dekanIdRaw = payload.get("dekan_id");
            if (dekanIdRaw != null) {
                if (dekanIdRaw.toString().isBlank()) {
                    faculty.setDekan(null); // remove dean if empty
                } else {
                    UUID dekanId = UUID.fromString(dekanIdRaw.toString());
                    Objects.requireNonNull(dekanId);
                    Teacher dekan = teacherRepo.findById(dekanId)
                            .orElseThrow(() -> new RuntimeException("Teacher (dekan) not found"));
                    faculty.setDekan(dekan);
                }
            }

            faculty.setUpdatedAt(LocalDateTime.now());
            facultyRepo.save(faculty);

            return ResponseEntity.ok(Map.of(
                    "message", "Faculty updated successfully",
                    "faculty_id", faculty.getFacultyId()
            ));
        } catch (Exception e) {
            logger.error("Failed to update faculty", e);
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to update faculty",
                    "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // DELETE FACULTY
    // ===============================
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteFaculty(@PathVariable UUID id) {
        try {
            if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing id"));
            if (!facultyRepo.existsById(id))
                return ResponseEntity.status(404).body(Map.of("error", "Faculty not found"));

            facultyRepo.deleteById(id);
            return ResponseEntity.ok(Map.of("message", "Faculty deleted successfully"));
        } catch (Exception e) {
            logger.error("Failed to delete faculty", e);
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to delete faculty",
                    "details", e.getMessage()
            ));
        }
    }
}
