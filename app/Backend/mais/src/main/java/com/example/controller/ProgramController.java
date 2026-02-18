package com.example.controller;

import com.example.entity.*;
import com.example.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.*;

@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RestController
@RequestMapping("/admin/programs")
public class ProgramController {

    private final ProgramRepository programRepository;
    private final FacultyRepository facultyRepository;
    private final TeacherRepository teacherRepository;
    private final SubjectRepository subjectRepository;
    private final StudentRepository studentRepository;
    private static final Logger logger = LoggerFactory.getLogger(ProgramController.class);

    public ProgramController(
            ProgramRepository programRepository,
            FacultyRepository facultyRepository,
            TeacherRepository teacherRepository,
            SubjectRepository subjectRepository,
            StudentRepository studentRepository
    ) {
        this.programRepository = programRepository;
        this.facultyRepository = facultyRepository;
        this.teacherRepository = teacherRepository;
        this.subjectRepository = subjectRepository;
        this.studentRepository = studentRepository;
    }

    // ======================================
    // 🔹 GET all programs
    // ======================================
    @GetMapping
    public List<Program> getAllPrograms() {
        return programRepository.findAllWithFacultyAndTeacher();
    }

    // ======================================
    // 🔹 GET program by ID (with subjects + students)
    // ======================================
    @GetMapping("/{programId}")
    public ResponseEntity<?> getProgramById(@PathVariable UUID programId) {
        if (programId == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "programId is required"));
        }
        return programRepository.findByIdWithSubjectsAndStudents(programId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 CREATE program
    // ======================================
    @SuppressWarnings("unchecked")
    @PostMapping
    public ResponseEntity<?> createProgram(@RequestBody Map<String, Object> payload) {
        try {
            String name = (String) payload.get("name");
            String studyType = (String) payload.get("studyType");
            String info = (String) payload.get("info");
            Integer durationYears = payload.get("durationYears") != null
                    ? (Integer) payload.get("durationYears") : 3;

            // ✅ Faculty
            Object facultyObj = payload.get("facultyId");
            if (facultyObj == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "facultyId is required"));
            }
            UUID facultyId;
            try {
                facultyId = UUID.fromString((String) facultyObj);
            } catch (Exception ex) {
                return ResponseEntity.badRequest().body(Map.of("error", "Invalid facultyId"));
            }
            Objects.requireNonNull(facultyId);
            Faculty faculty = facultyRepository.findById(facultyId)
                    .orElseThrow(() -> new IllegalArgumentException("Faculty not found"));

            // Check for duplicate program name in the same faculty
            Optional<Program> existingProgram = programRepository.findByFacultyIdAndName(facultyId, name);
            if (existingProgram.isPresent()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Program s týmto názvom už v tejto fakulte existuje",
                        "details", "Program with name '" + name + "' already exists in this faculty"
                ));
            }

            // ✅ Create program
            Program program = new Program();
            program.setName(name);
            program.setStudyType(studyType);
            program.setDurationYears(durationYears);
            program.setInfo(info);
            program.setFaculty(faculty);

            // ✅ Leading teacher
            if (payload.containsKey("leadingTeacherId")) {
                Object leaderObj = payload.get("leadingTeacherId");
                if (leaderObj == null) {
                    // explicit null: clear leading teacher
                    program.setLeadingTeacher(null);
                } else if (leaderObj instanceof String) {
                    try {
                        UUID teacherId = UUID.fromString((String) leaderObj);
                        Objects.requireNonNull(teacherId);
                        Teacher teacher = teacherRepository.findById(teacherId)
                                .orElseThrow(() -> new IllegalArgumentException("Teacher not found"));
                        program.setLeadingTeacher(teacher);
                    } catch (IllegalArgumentException ex) {
                        return ResponseEntity.badRequest().body(Map.of("error", "Invalid leadingTeacherId"));
                    }
                } else {
                    return ResponseEntity.badRequest().body(Map.of("error", "leadingTeacherId must be a string UUID or null"));
                }
            }

            programRepository.save(program);

            // ✅ Add subjects
            if (payload.containsKey("subjects")) {
                Object subjectsObj = payload.get("subjects");
                if (subjectsObj instanceof List) {
                    List<?> rawSubjects = (List<?>) subjectsObj;
                    for (Object elem : rawSubjects) {
                        if (!(elem instanceof Map)) continue;
                        Map<String, Object> s = (Map<String, Object>) elem;
                        Subject subject = new Subject();
                        subject.setProgram(program);
                        subject.setFaculty(faculty);
                        subject.setName((String) s.get("name"));
                        subject.setCredits((Integer) s.getOrDefault("credits", 5));
                        subject.setYear((Integer) s.getOrDefault("year", 1));
                        subject.setSemester((String) s.getOrDefault("semester", "Zimný"));
                        subjectRepository.save(subject);
                    }
                }
            }

            // ✅ Assign students
            if (payload.containsKey("studentIds")) {
                Object studentIdsObj = payload.get("studentIds");
                if (studentIdsObj instanceof List) {
                    for (Object idObj : (List<?>) studentIdsObj) {
                        if (!(idObj instanceof String)) continue;
                        String sid = (String) idObj;
                        try {
                            UUID stuId = UUID.fromString(sid);
                            Objects.requireNonNull(stuId);
                            studentRepository.findById(stuId).ifPresent(s -> {
                                s.setProgram(program);
                                studentRepository.save(s);
                            });
                        } catch (IllegalArgumentException ignored) {
                            // skip invalid UUIDs
                        }
                    }
                }
            }

            return ResponseEntity.ok(Map.of(
                    "message", "Program created successfully",
                    "programId", program.getProgramId()
            ));
        } catch (Exception e) {
            logger.error("Failed to create program", e);
            return ResponseEntity.badRequest().body(Map.of(
                "error", "Failed to create program",
                "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 UPDATE program
    // ======================================
    @PutMapping("/{programId}")
    public ResponseEntity<?> updateProgram(@PathVariable UUID programId, @RequestBody Map<String, Object> payload) {
        if (programId == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "programId is required"));
        }
        return programRepository.findById(programId).map(program -> {
            try {
                String newName = payload.containsKey("name") ? (String) payload.get("name") : null;
                Faculty currentFaculty = program.getFaculty();
                UUID facultyId = currentFaculty != null ? currentFaculty.getFacultyId() : null;
                
                if (payload.containsKey("facultyId")) {
                    Object fObj = payload.get("facultyId");
                    try {
                        facultyId = UUID.fromString((String) fObj);
                    } catch (Exception ex) {
                        return ResponseEntity.badRequest().body(Map.of("error", "Invalid facultyId"));
                    }
                    Objects.requireNonNull(facultyId);
                    Faculty faculty = facultyRepository.findById(facultyId)
                            .orElseThrow(() -> new IllegalArgumentException("Faculty not found"));
                    program.setFaculty(faculty);
                }
                
                // Check for duplicate name if name is being changed
                if (newName != null && !newName.equals(program.getName())) {
                    Optional<Program> existingProgram = programRepository.findByFacultyIdAndName(facultyId, newName);
                    if (existingProgram.isPresent() && !existingProgram.get().getProgramId().equals(programId)) {
                        return ResponseEntity.badRequest().body(Map.of(
                                "error", "Program s týmto názvom už v tejto fakulte existuje",
                                "details", "Program with name '" + newName + "' already exists in this faculty"
                        ));
                    }
                    program.setName(newName);
                }
                
                if (payload.containsKey("studyType"))
                    program.setStudyType((String) payload.get("studyType"));
                if (payload.containsKey("durationYears"))
                    program.setDurationYears((Integer) payload.get("durationYears"));
                if (payload.containsKey("info"))
                    program.setInfo((String) payload.get("info"));

                if (payload.containsKey("leadingTeacherId")) {
                    if (payload.get("leadingTeacherId") == null) {
                        program.setLeadingTeacher(null);
                    } else {
                        Object tObj = payload.get("leadingTeacherId");
                        if (!(tObj instanceof String)) {
                            return ResponseEntity.badRequest().body(Map.of("error", "leadingTeacherId must be a string UUID or null"));
                        }
                        UUID teacherId;
                        try {
                            teacherId = UUID.fromString((String) tObj);
                        } catch (IllegalArgumentException ex) {
                            return ResponseEntity.badRequest().body(Map.of("error", "Invalid leadingTeacherId"));
                        }
                        Objects.requireNonNull(teacherId);
                        Teacher teacher = teacherRepository.findById(teacherId)
                                .orElseThrow(() -> new IllegalArgumentException("Teacher not found"));
                        program.setLeadingTeacher(teacher);
                    }
                }

                programRepository.save(program);
                return ResponseEntity.ok(Map.of("message", "Program updated successfully", "program", program));

            } catch (Exception e) {
                logger.error("Failed to update program", e);
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Failed to update program",
                        "details", e.getMessage()
                ));
            }
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 DELETE program (cascade deletes subjects)
    // ======================================
    @DeleteMapping("/{programId}")
    public ResponseEntity<?> deleteProgram(@PathVariable UUID programId) {
        if (programId == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "programId is required"));
        }
        return programRepository.findById(programId).map(program -> {
            try {
                Objects.requireNonNull(program);
                programRepository.delete(program);
                return ResponseEntity.ok(Map.of("message", "Program deleted successfully"));
            } catch (Exception e) {
                logger.error("Failed to delete program", e);
                return ResponseEntity.internalServerError().body(Map.of(
                        "error", "Failed to delete program",
                        "details", e.getMessage()
                ));
            }
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 GET all subjects for a program
    // ======================================
    @GetMapping("/{programId}/subjects")
    public ResponseEntity<?> getSubjectsByProgram(
            @PathVariable UUID programId,
            @RequestParam(required = false) Integer year,
            @RequestParam(required = false) String semester
    ) {
        if (programId == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "programId is required"));
        }

        if (!programRepository.existsById(programId)) {
            return ResponseEntity.notFound().build();
        }

        if (year != null && semester != null)
            return ResponseEntity.ok(subjectRepository.findByProgram_ProgramIdAndYearAndSemester(programId, year, semester));
        else if (year != null)
            return ResponseEntity.ok(subjectRepository.findByProgram_ProgramIdAndYear(programId, year));
        else
            return ResponseEntity.ok(subjectRepository.findByProgram_ProgramId(programId));
    }

    // ======================================
    // 🔹 GET all students for a program
    // ======================================
    @GetMapping("/{programId}/students")
    public ResponseEntity<?> getStudentsByProgram(@PathVariable UUID programId) {
        if (programId == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "programId is required"));
        }

        if (!programRepository.existsById(programId))
            return ResponseEntity.notFound().build();

        return ResponseEntity.ok(studentRepository.findAllByProgramIdWithUserAndFaculty(programId));
    }
}
