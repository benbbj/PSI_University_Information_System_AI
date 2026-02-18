package com.example.controller;

import com.example.entity.*;
import com.example.repository.*;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.*;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.RequestParam;
import java.util.stream.Stream;
import java.util.stream.Collectors;

@RestController
@RequestMapping("/admin/thesis")
public class ThesisController {

    private final ThesisRepository thesisRepository;
    private final ThesisStudentRepository thesisStudentRepository;
    private final TeacherRepository teacherRepository;
    private final StudentRepository studentRepository;
    private final FacultyRepository facultyRepository;
    private final ProgramRepository programRepository;

    public ThesisController(
            ThesisRepository thesisRepository,
            ThesisStudentRepository thesisStudentRepository,
            TeacherRepository teacherRepository,
            StudentRepository studentRepository,
            FacultyRepository facultyRepository,
            ProgramRepository programRepository
    ) {
        this.thesisRepository = thesisRepository;
        this.thesisStudentRepository = thesisStudentRepository;
        this.teacherRepository = teacherRepository;
        this.studentRepository = studentRepository;
        this.facultyRepository = facultyRepository;
        this.programRepository = programRepository;
    }

    private static final Logger logger = LoggerFactory.getLogger(ThesisController.class);

    // ======================================
    // 🔹 GET all theses
    // ======================================
    @GetMapping
    public ResponseEntity<?> getAllTheses(@RequestParam(name = "periodId", required = false) UUID periodId) {
        try {
            List<Thesis> theses = thesisRepository.findAll();
            Stream<Thesis> stream = theses.stream();
            if (periodId != null) {
                stream = stream.filter(t -> t.getPeriod() != null && periodId.equals(t.getPeriod().getPeriodId()));
            }
            return ResponseEntity.ok(stream.map(this::mapThesisToDTO).collect(Collectors.toList()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch theses", "message", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 GET thesis by ID
    // ======================================
    @GetMapping("/{thesisId}")
    public ResponseEntity<?> getThesisById(@PathVariable UUID thesisId) {
        try {
            Objects.requireNonNull(thesisId);
            final UUID thId = Objects.requireNonNull(thesisId);
            Thesis thesis = thesisRepository.findById(thId)
                .orElseThrow(() -> new RuntimeException("Thesis not found"));
            return ResponseEntity.ok(mapThesisToDTO(thesis));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND)
                    .body(Map.of("error", "Thesis not found", "message", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 GET theses by supervisor (teacher)
    // ======================================
    @GetMapping("/supervisor/{teacherId}")
    public ResponseEntity<?> getThesesBySupervisor(@PathVariable UUID teacherId, @RequestParam(name = "periodId", required = false) UUID periodId) {
        try {
            Objects.requireNonNull(teacherId);
            final UUID tId = Objects.requireNonNull(teacherId);
            List<Thesis> theses = thesisRepository.findBySupervisorId(tId);
            Stream<Thesis> stream = theses.stream();
            if (periodId != null) stream = stream.filter(t -> t.getPeriod() != null && periodId.equals(t.getPeriod().getPeriodId()));
            return ResponseEntity.ok(stream.map(this::mapThesisToDTO).collect(Collectors.toList()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch theses", "message", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 GET theses by student
    // ======================================
    @GetMapping("/student/{studentId}")
    public ResponseEntity<?> getThesesByStudent(@PathVariable UUID studentId, @RequestParam(name = "periodId", required = false) UUID periodId) {
        try {
            Objects.requireNonNull(studentId);
            final UUID stId = Objects.requireNonNull(studentId);
            List<Thesis> theses = thesisRepository.findByStudentId(stId);
            Stream<Thesis> stream = theses.stream();
            if (periodId != null) stream = stream.filter(t -> t.getPeriod() != null && periodId.equals(t.getPeriod().getPeriodId()));
            return ResponseEntity.ok(stream.map(this::mapThesisToDTO).collect(Collectors.toList()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch theses", "message", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 GET available theses (not assigned)
    // ======================================
    @GetMapping("/available")
    public ResponseEntity<?> getAvailableTheses(@RequestParam(name = "periodId", required = false) UUID periodId) {
        try {
            List<Thesis> theses = thesisRepository.findByStatus("Available");
            Stream<Thesis> stream = theses.stream();
            if (periodId != null) stream = stream.filter(t -> t.getPeriod() != null && periodId.equals(t.getPeriod().getPeriodId()));
            return ResponseEntity.ok(stream.map(this::mapThesisToDTO).collect(Collectors.toList()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch theses", "message", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 SEARCH theses by title/description
    // ======================================
    @GetMapping("/search")
    public ResponseEntity<?> searchTheses(@RequestParam String query) {
        try {
            List<Thesis> theses = thesisRepository.searchTheses(query);
            return ResponseEntity.ok(theses.stream()
                    .map(this::mapThesisToDTO)
                    .collect(Collectors.toList()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to search theses", "message", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 CREATE new thesis
    // ======================================
    @PostMapping
    @Transactional
    public ResponseEntity<?> createThesis(@RequestBody Map<String, Object> request) {
        try {
            Thesis thesis = new Thesis();
            thesis.setTitle((String) request.get("title"));
            thesis.setSubtitle((String) request.get("subtitle"));
            thesis.setType((String) request.get("type"));
            thesis.setDescription((String) request.get("description"));
            thesis.setInstructions((String) request.get("instructions"));
            thesis.setKeywords((String) request.get("keywords"));
            thesis.setAbstract_((String) request.get("abstract"));

            // Set supervisor (required)
            final UUID supervisorId;
            try {
                supervisorId = UUID.fromString(Objects.requireNonNull(request.get("supervisorId")).toString());
            } catch (Exception ex) {
                logger.error("Invalid supervisorId in createThesis", ex);
                return ResponseEntity.badRequest().body(Map.of("error", "Invalid supervisorId"));
            }
            final UUID supId = Objects.requireNonNull(supervisorId);
            Teacher supervisor = teacherRepository.findById(supId)
                    .orElseThrow(() -> new RuntimeException("Supervisor not found"));
            thesis.setSupervisor(supervisor);

            // Set consultant (optional)
            if (request.containsKey("consultantId") && request.get("consultantId") != null) {
                try {
                    UUID consultantId = UUID.fromString(request.get("consultantId").toString());
                    final UUID consId = Objects.requireNonNull(consultantId);
                    Teacher consultant = teacherRepository.findById(consId)
                            .orElseThrow(() -> new RuntimeException("Consultant not found"));
                    thesis.setConsultant(consultant);
                } catch (Exception ex) {
                    logger.error("Invalid consultantId in createThesis", ex);
                    return ResponseEntity.badRequest().body(Map.of("error", "Invalid consultantId"));
                }
            }

            // Set opponent (optional)
            if (request.containsKey("opponentId") && request.get("opponentId") != null) {
                try {
                    UUID opponentId = UUID.fromString(request.get("opponentId").toString());
                    final UUID oppId = Objects.requireNonNull(opponentId);
                    Teacher opponent = teacherRepository.findById(oppId)
                            .orElseThrow(() -> new RuntimeException("Opponent not found"));
                    thesis.setOpponent(opponent);
                } catch (Exception ex) {
                    logger.error("Invalid opponentId in createThesis", ex);
                    return ResponseEntity.badRequest().body(Map.of("error", "Invalid opponentId"));
                }
            }

            // Set faculty (required)
            final UUID facultyId;
            try {
                facultyId = UUID.fromString(Objects.requireNonNull(request.get("facultyId")).toString());
            } catch (Exception ex) {
                logger.error("Invalid facultyId in createThesis", ex);
                return ResponseEntity.badRequest().body(Map.of("error", "Invalid facultyId"));
            }
            final UUID facId = Objects.requireNonNull(facultyId);
            Faculty faculty = facultyRepository.findById(facId)
                    .orElseThrow(() -> new RuntimeException("Faculty not found"));
            thesis.setFaculty(faculty);

            // Set program (optional)
            if (request.containsKey("programId") && request.get("programId") != null) {
                try {
                    UUID programId = UUID.fromString(request.get("programId").toString());
                    final UUID progId = Objects.requireNonNull(programId);
                    Program program = programRepository.findById(progId)
                            .orElseThrow(() -> new RuntimeException("Program not found"));
                    thesis.setProgram(program);
                } catch (Exception ex) {
                    logger.error("Invalid programId in createThesis", ex);
                    return ResponseEntity.badRequest().body(Map.of("error", "Invalid programId"));
                }
            }

            thesis.setDepartment((String) request.get("department"));
            thesis.setPrimaryLang((String) request.get("primaryLang"));
            thesis.setSecondaryLang((String) request.get("secondaryLang"));
            thesis.setStatus("Available"); // Default status
            thesis.setCreatedAt(LocalDateTime.now());
            thesis.setUpdatedAt(LocalDateTime.now());
            thesis.setAdditionalInfo((String) request.get("additionalInfo"));

            Thesis savedThesis = thesisRepository.save(thesis);
            return ResponseEntity.status(HttpStatus.CREATED).body(mapThesisToDTO(savedThesis));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Failed to create thesis", "message", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 UPDATE thesis
    // ======================================
    @PutMapping("/{thesisId}")
    @Transactional
    public ResponseEntity<?> updateThesis(@PathVariable UUID thesisId, @RequestBody Map<String, Object> request) {
        try {
            Objects.requireNonNull(thesisId);
            final UUID thId = Objects.requireNonNull(thesisId);
            Thesis thesis = thesisRepository.findById(thId)
                    .orElseThrow(() -> new RuntimeException("Thesis not found"));

            // Update basic fields
            if (request.containsKey("title")) thesis.setTitle((String) request.get("title"));
            if (request.containsKey("subtitle")) thesis.setSubtitle((String) request.get("subtitle"));
            if (request.containsKey("type")) thesis.setType((String) request.get("type"));
            if (request.containsKey("description")) thesis.setDescription((String) request.get("description"));
            if (request.containsKey("instructions")) thesis.setInstructions((String) request.get("instructions"));
            if (request.containsKey("keywords")) thesis.setKeywords((String) request.get("keywords"));
            if (request.containsKey("abstract")) thesis.setAbstract_((String) request.get("abstract"));
            if (request.containsKey("department")) thesis.setDepartment((String) request.get("department"));
            if (request.containsKey("primaryLang")) thesis.setPrimaryLang((String) request.get("primaryLang"));
            if (request.containsKey("secondaryLang")) thesis.setSecondaryLang((String) request.get("secondaryLang"));
            if (request.containsKey("status")) thesis.setStatus((String) request.get("status"));
            if (request.containsKey("additionalInfo")) thesis.setAdditionalInfo((String) request.get("additionalInfo"));

            // Update consultant
            if (request.containsKey("consultantId")) {
                if (request.get("consultantId") != null) {
                    try {
                        UUID consultantId = UUID.fromString(request.get("consultantId").toString());
                        final UUID consId = Objects.requireNonNull(consultantId);
                        Teacher consultant = teacherRepository.findById(consId)
                            .orElseThrow(() -> new RuntimeException("Consultant not found"));
                        thesis.setConsultant(consultant);
                    } catch (Exception ex) {
                        logger.error("Invalid consultantId in updateThesis", ex);
                        return ResponseEntity.badRequest().body(Map.of("error", "Invalid consultantId"));
                    }
                } else {
                    thesis.setConsultant(null);
                }
            }

            // Update opponent
            if (request.containsKey("opponentId")) {
                if (request.get("opponentId") != null) {
                    try {
                        UUID opponentId = UUID.fromString(request.get("opponentId").toString());
                        final UUID oppId = Objects.requireNonNull(opponentId);
                        Teacher opponent = teacherRepository.findById(oppId)
                            .orElseThrow(() -> new RuntimeException("Opponent not found"));
                        thesis.setOpponent(opponent);
                    } catch (Exception ex) {
                        logger.error("Invalid opponentId in updateThesis", ex);
                        return ResponseEntity.badRequest().body(Map.of("error", "Invalid opponentId"));
                    }
                } else {
                    thesis.setOpponent(null);
                }
            }

            thesis.setUpdatedAt(LocalDateTime.now());
            Thesis updatedThesis = thesisRepository.save(thesis);
            return ResponseEntity.ok(mapThesisToDTO(updatedThesis));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Failed to update thesis", "message", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 ASSIGN student to thesis
    // ======================================
    @PostMapping("/{thesisId}/assign")
    @Transactional
    public ResponseEntity<?> assignStudentToThesis(
            @PathVariable UUID thesisId,
            @RequestBody Map<String, Object> request
    ) {
        try {
            Objects.requireNonNull(thesisId);
            final UUID thId = Objects.requireNonNull(thesisId);
            Thesis thesis = thesisRepository.findById(thId)
                .orElseThrow(() -> new RuntimeException("Thesis not found"));

            final UUID studentId;
            try {
            studentId = UUID.fromString(Objects.requireNonNull(request.get("studentId")).toString());
            } catch (Exception ex) {
            logger.error("Invalid studentId in assignStudentToThesis", ex);
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid studentId"));
            }
            final UUID stId = Objects.requireNonNull(studentId);
            Student student = studentRepository.findById(stId)
                .orElseThrow(() -> new RuntimeException("Student not found"));

            // Check if student is already assigned
            Optional<ThesisStudent> existing = thesisStudentRepository.findByThesisAndStudent(thId, stId);
            if (existing.isPresent()) {
                return ResponseEntity.status(HttpStatus.CONFLICT)
                        .body(Map.of("error", "Student is already assigned to this thesis"));
            }

            // Check if this is the first student (primary author)
            List<ThesisStudent> existingStudents = thesisStudentRepository.findByThesisId(thId);
            boolean isPrimary = existingStudents.isEmpty();

            ThesisStudent thesisStudent = new ThesisStudent();
            thesisStudent.setThesis(thesis);
            thesisStudent.setStudent(student);
            thesisStudent.setAssignedAt(LocalDateTime.now());
            thesisStudent.setRole(isPrimary ? "Author" : "Co-Author");
            thesisStudent.setIsPrimary(isPrimary);

            thesisStudentRepository.save(thesisStudent);

            // Update thesis status
            if (thesis.getStatus() != null && thesis.getStatus().equals("Available")) {
                thesis.setStatus("Assigned");
                thesis.setAssignedAt(LocalDateTime.now());
                thesis.setUpdatedAt(LocalDateTime.now());
                thesisRepository.save(thesis);
            }

            return ResponseEntity.ok(Map.of(
                    "message", "Student assigned successfully",
                    "thesis", mapThesisToDTO(thesis)
            ));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Failed to assign student", "message", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 UNASSIGN student from thesis
    // ======================================
    @DeleteMapping("/{thesisId}/unassign/{studentId}")
    @Transactional
    public ResponseEntity<?> unassignStudentFromThesis(
            @PathVariable UUID thesisId,
            @PathVariable UUID studentId
    ) {
        try {
            Objects.requireNonNull(thesisId);
            Objects.requireNonNull(studentId);
            final UUID thId = Objects.requireNonNull(thesisId);
            final UUID stId = Objects.requireNonNull(studentId);
            ThesisStudent thesisStudent = thesisStudentRepository.findByThesisAndStudent(thId, stId)
                .orElseThrow(() -> new RuntimeException("Assignment not found"));

            final ThesisStudent tsToDelete = Objects.requireNonNull(thesisStudent);
            thesisStudentRepository.delete(tsToDelete);

            // If no more students, set thesis back to Available
            List<ThesisStudent> remainingStudents = thesisStudentRepository.findByThesisId(thId);
            if (remainingStudents.isEmpty()) {
                Thesis thesis = thesisRepository.findById(thId)
                        .orElseThrow(() -> new RuntimeException("Thesis not found"));
                thesis.setStatus("Available");
                thesis.setAssignedAt(null);
                thesis.setUpdatedAt(LocalDateTime.now());
                thesisRepository.save(thesis);
            }

            return ResponseEntity.ok(Map.of("message", "Student unassigned successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Failed to unassign student", "message", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 GET students assigned to thesis
    // ======================================
    @GetMapping("/{thesisId}/students")
    public ResponseEntity<?> getThesisStudents(@PathVariable UUID thesisId) {
        try {
            Objects.requireNonNull(thesisId);
            final UUID thId = Objects.requireNonNull(thesisId);
            List<ThesisStudent> thesisStudents = thesisStudentRepository.findByThesisId(thId);
            return ResponseEntity.ok(thesisStudents.stream()
                    .map(ts -> Map.of(
                            "studentId", ts.getStudent().getStudentId().toString(),
                            "studentName", ts.getStudent().getName(),
                            "role", ts.getRole(),
                            "isPrimary", ts.getIsPrimary(),
                            "assignedAt", ts.getAssignedAt().toString()
                    ))
                    .collect(Collectors.toList()));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.INTERNAL_SERVER_ERROR)
                    .body(Map.of("error", "Failed to fetch students", "message", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 DELETE thesis
    // ======================================
    @DeleteMapping("/{thesisId}")
    @Transactional
    public ResponseEntity<?> deleteThesis(@PathVariable UUID thesisId) {
        try {
            Objects.requireNonNull(thesisId);
            final UUID thId = Objects.requireNonNull(thesisId);
                Thesis thesis = thesisRepository.findById(thId)
                    .orElseThrow(() -> new RuntimeException("Thesis not found"));
                final Thesis thToDelete = Objects.requireNonNull(thesis);
                thesisRepository.delete(thToDelete);
            return ResponseEntity.ok(Map.of("message", "Thesis deleted successfully"));
        } catch (Exception e) {
            return ResponseEntity.status(HttpStatus.BAD_REQUEST)
                    .body(Map.of("error", "Failed to delete thesis", "message", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 Helper method to map Thesis to DTO
    // ======================================
    private Map<String, Object> mapThesisToDTO(Thesis thesis) {
        Map<String, Object> dto = new HashMap<>();
        dto.put("thesisId", thesis.getThesisId().toString());
        dto.put("title", thesis.getTitle());
        dto.put("subtitle", thesis.getSubtitle());
        dto.put("type", thesis.getType());
        dto.put("description", thesis.getDescription());
        dto.put("instructions", thesis.getInstructions());
        dto.put("keywords", thesis.getKeywords());
        dto.put("abstract", thesis.getAbstract_());
        dto.put("department", thesis.getDepartment());
        dto.put("primaryLang", thesis.getPrimaryLang());
        dto.put("secondaryLang", thesis.getSecondaryLang());
        dto.put("status", thesis.getStatus());
        dto.put("createdAt", thesis.getCreatedAt() != null ? thesis.getCreatedAt().toString() : null);
        dto.put("assignedAt", thesis.getAssignedAt() != null ? thesis.getAssignedAt().toString() : null);
        dto.put("deadline", thesis.getDeadline() != null ? thesis.getDeadline().toString() : null);
        dto.put("additionalInfo", thesis.getAdditionalInfo());

        // Supervisor
        if (thesis.getSupervisor() != null) {
            dto.put("supervisorId", thesis.getSupervisor().getTeacherId().toString());
            dto.put("supervisorName", thesis.getSupervisor().getName());
        }

        // Consultant
        if (thesis.getConsultant() != null) {
            dto.put("consultantId", thesis.getConsultant().getTeacherId().toString());
            dto.put("consultantName", thesis.getConsultant().getName());
        }

        // Opponent
        if (thesis.getOpponent() != null) {
            dto.put("opponentId", thesis.getOpponent().getTeacherId().toString());
            dto.put("opponentName", thesis.getOpponent().getName());
        }

        // Faculty
        if (thesis.getFaculty() != null) {
            dto.put("facultyId", thesis.getFaculty().getFacultyId().toString());
            dto.put("facultyName", thesis.getFaculty().getName());
        }

        // Program
        if (thesis.getProgram() != null) {
            dto.put("programId", thesis.getProgram().getProgramId().toString());
            dto.put("programName", thesis.getProgram().getName());
        }

        // Students
        List<ThesisStudent> thesisStudents = thesisStudentRepository.findByThesisId(thesis.getThesisId());
        dto.put("students", thesisStudents.stream()
                .map(ts -> Map.of(
                        "studentId", ts.getStudent().getStudentId().toString(),
                        "studentName", ts.getStudent().getName(),
                        "role", ts.getRole(),
                        "isPrimary", ts.getIsPrimary()
                ))
                .collect(Collectors.toList()));

        return dto;
    }
}
