package com.example.controller;

import com.example.entity.Program;
import com.example.repository.ProgramRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.stream.Collectors;

@RestController
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RequestMapping("/api")
public class PublicProgramController {

    private final ProgramRepository programRepository;
    private static final Logger logger = LoggerFactory.getLogger(PublicProgramController.class);

    public PublicProgramController(ProgramRepository programRepository) {
        this.programRepository = programRepository;
    }

    /**
     * Public endpoint to list programs. Optional `facultyId` filters by faculty.
     */
    @GetMapping("/programs")
    public ResponseEntity<?> listPrograms(@RequestParam(required = false) UUID facultyId) {
        try {
            List<Program> progs = programRepository.findAllWithFacultyAndTeacher();
            if (facultyId != null) {
                progs = progs.stream()
                        .filter(p -> p.getFaculty() != null && Objects.equals(p.getFaculty().getFacultyId(), facultyId))
                        .collect(Collectors.toList());
            }
            return ResponseEntity.ok(progs);
        } catch (Exception e) {
            logger.error("Failed to list programs", e);
            return ResponseEntity.internalServerError().body(java.util.Map.of("error", "Failed to fetch programs", "details", e.getMessage()));
        }
    }
}
