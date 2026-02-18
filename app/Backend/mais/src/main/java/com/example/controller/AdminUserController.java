package com.example.controller;

import com.example.entity.*;
import com.example.repository.*;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import java.util.Objects;

import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.*;

@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RestController
@RequestMapping("/admin/users")
public class AdminUserController {

    private final UserRepository userRepo;
    private final StudentRepository studentRepo;
    private final TeacherRepository teacherRepo;
    private final FacultyRepository facultyRepo;
    private final ProgramRepository programRepo;
    private final PasswordEncoder encoder = new BCryptPasswordEncoder();

    public AdminUserController(
            UserRepository userRepo,
            StudentRepository studentRepo,
            TeacherRepository teacherRepo,
            FacultyRepository facultyRepo,
            ProgramRepository programRepo
    ) {
        this.userRepo = userRepo;
        this.studentRepo = studentRepo;
        this.teacherRepo = teacherRepo;
        this.facultyRepo = facultyRepo;
        this.programRepo = programRepo;
    }

    private static final Logger logger = LoggerFactory.getLogger(AdminUserController.class);

    // ===============================
    // CREATE STUDENT (Full mapping, returns entity)
    // ===============================
    @PostMapping("/student")
    public ResponseEntity<?> createStudent(@RequestBody Map<String, Object> payload) {
        if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "missing body"));
        try {
            // --- Required user email ---
            String email = asString(payload.get("email"));
            if (email == null || email.isBlank())
                return ResponseEntity.badRequest().body(Map.of("error", "Email is required"));

            if (userRepo.findByEmail(email).isPresent())
                return ResponseEntity.badRequest().body(Map.of("error", "User with this email already exists."));

            // --- Required faculty ---
            UUID facultyId = asUuid(payload.get("faculty_id"));
            if (facultyId == null)
                return ResponseEntity.badRequest().body(Map.of("error", "faculty_id is required"));

                UUID facultyIdNonNull = Objects.requireNonNull(facultyId, "faculty_id");
                Faculty faculty = facultyRepo.findById(facultyIdNonNull)
                    .orElseThrow(() -> new RuntimeException("Faculty not found"));

            // --- Create User ---
            User user = new User();
            user.setUsername(orDefault(asString(payload.get("username")), email.split("@")[0]));
            user.setEmail(email);
            user.setPassword(encoder.encode(orDefault(asString(payload.get("password")), "student"))); // default
            user.setRole("student");
            user.setActive(asBool(payload.get("isActive"), true));
            user.setCreatedAt(LocalDateTime.now());
            user.setLastLogin(null);
            user.setSessionToken(asString(payload.get("sessionToken")));
            user.setSessionExpiresAt(asLocalDateTime(payload.get("sessionExpiresAt")));
            user.setSessionIpAddress(asString(payload.get("sessionIpAddress")));
            user.setSessionUserAgent(asString(payload.get("sessionUserAgent")));
            user.setPermissions(toStringArray(payload.get("permissions")));
            user.setTwoFactorEnabled(asBool(payload.get("twoFactorEnabled"), false));
            user.setLastPasswordChange(LocalDateTime.now());
            userRepo.save(user);

            // --- Create Student ---
            Student student = new Student();
            student.setUser(user);
            student.setFaculty(faculty);

            student.setName(asString(payload.get("name")));
            student.setChipCard(asString(payload.get("chipCard")));
            student.setStudentNumber(asString(payload.get("studentNumber")));
            student.setStudyNumber(asString(payload.get("studyNumber")));
            student.setBirthDate(asLocalDate(payload.get("birthDate")));
            student.setBirthPlace(asString(payload.get("birthPlace")));
            student.setPersonalId(asString(payload.get("personalId")));
            student.setIdCard(asString(payload.get("idCard")));
            student.setPassport(asString(payload.get("passport")));
            student.setNationality(asString(payload.get("nationality")));
            student.setMaritalStatus(asString(payload.get("maritalStatus")));
            student.setHealthStatus(asString(payload.get("healthStatus")));
            student.setPermanentAddress(asString(payload.get("permanentAddress")));
            student.setPostalAddress(asString(payload.get("postalAddress")));
            student.setPhone(asString(payload.get("phone")));
            student.setBankAccount(asString(payload.get("bankAccount")));
            student.setBankIban(asString(payload.get("bankIban")));
            student.setConsentData(asString(payload.get("consentData")));
            student.setConsentOffers(asString(payload.get("consentOffers")));
            student.setVariableSymbolHousing(asString(payload.get("variableSymbolHousing")));
            student.setVariableSymbolStudy(toStringArray(payload.get("variableSymbolStudy")));
            student.setVariableSymbolOther(toStringArray(payload.get("variableSymbolOther")));

            // --- Optional program assignment ---
            if (payload.containsKey("program_id") && payload.get("program_id") != null) {
                UUID programId = asUuid(payload.get("program_id"));
                if (programId != null) {
                    var program = programRepo.findById(programId)
                            .orElseThrow(() -> new RuntimeException("Program not found"));
                    student.setProgram(program);
                }
            }

            studentRepo.save(student);

            // Return full entity with nested user & faculty
            Optional<Student> reloaded = studentRepo.findByIdWithUser(student.getStudentId());
            if (reloaded.isPresent()) {
                return ResponseEntity.ok(reloaded.get());
            } else {
                return ResponseEntity.internalServerError().body(Map.of("error", "Created but failed to reload"));
            }
        } catch (Exception e) {
            logger.error("Failed to create student", e);
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to create student",
                    "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // UPDATE STUDENT (Full mapping, returns entity)
    // ===============================
    @PutMapping("/student/{id}")
    public ResponseEntity<?> updateStudent(@PathVariable UUID id, @RequestBody Map<String, Object> payload) {
        if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "id is required"));
        if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "missing body"));
        try {
            UUID idNonNull = Objects.requireNonNull(id);
            Student student = studentRepo.findById(idNonNull)
                    .orElseThrow(() -> new RuntimeException("Student not found"));

            // Student fields (set only if present)
            if (payload.containsKey("name")) student.setName(asString(payload.get("name")));
            if (payload.containsKey("chipCard")) student.setChipCard(asString(payload.get("chipCard")));
            if (payload.containsKey("studentNumber")) student.setStudentNumber(asString(payload.get("studentNumber")));
            if (payload.containsKey("studyNumber")) student.setStudyNumber(asString(payload.get("studyNumber")));
            if (payload.containsKey("birthDate")) student.setBirthDate(asLocalDate(payload.get("birthDate")));
            if (payload.containsKey("birthPlace")) student.setBirthPlace(asString(payload.get("birthPlace")));
            if (payload.containsKey("personalId")) student.setPersonalId(asString(payload.get("personalId")));
            if (payload.containsKey("idCard")) student.setIdCard(asString(payload.get("idCard")));
            if (payload.containsKey("passport")) student.setPassport(asString(payload.get("passport")));
            if (payload.containsKey("nationality")) student.setNationality(asString(payload.get("nationality")));
            if (payload.containsKey("maritalStatus")) student.setMaritalStatus(asString(payload.get("maritalStatus")));
            if (payload.containsKey("healthStatus")) student.setHealthStatus(asString(payload.get("healthStatus")));
            if (payload.containsKey("permanentAddress")) student.setPermanentAddress(asString(payload.get("permanentAddress")));
            if (payload.containsKey("postalAddress")) student.setPostalAddress(asString(payload.get("postalAddress")));
            if (payload.containsKey("phone")) student.setPhone(asString(payload.get("phone")));
            if (payload.containsKey("bankAccount")) student.setBankAccount(asString(payload.get("bankAccount")));
            if (payload.containsKey("bankIban")) student.setBankIban(asString(payload.get("bankIban")));
            if (payload.containsKey("consentData")) student.setConsentData(asString(payload.get("consentData")));
            if (payload.containsKey("consentOffers")) student.setConsentOffers(asString(payload.get("consentOffers")));
            if (payload.containsKey("variableSymbolHousing")) student.setVariableSymbolHousing(asString(payload.get("variableSymbolHousing")));
            if (payload.containsKey("variableSymbolStudy")) student.setVariableSymbolStudy(toStringArray(payload.get("variableSymbolStudy")));
            if (payload.containsKey("variableSymbolOther")) student.setVariableSymbolOther(toStringArray(payload.get("variableSymbolOther")));

            // Faculty
            if (payload.containsKey("faculty_id") && payload.get("faculty_id") != null) {
                UUID facultyId = asUuid(payload.get("faculty_id"));
                if (facultyId == null) return ResponseEntity.badRequest().body(Map.of("error", "faculty_id is invalid"));
                UUID facultyIdNonNull = Objects.requireNonNull(facultyId);
                Faculty faculty = facultyRepo.findById(facultyIdNonNull)
                        .orElseThrow(() -> new RuntimeException("Faculty not found"));
                student.setFaculty(faculty);
            }

            // Program
            if (payload.containsKey("program_id")) {
                Object progVal = payload.get("program_id");
                if (progVal == null) {
                    // explicit null -> unset program
                    student.setProgram(null);
                } else {
                    UUID programId = asUuid(progVal);
                    if (programId == null) {
                        return ResponseEntity.badRequest().body(Map.of("error", "program_id is invalid"));
                    }
                    var program = programRepo.findById(programId)
                            .orElseThrow(() -> new RuntimeException("Program not found"));
                    student.setProgram(program);
                }
            }

            // Linked User updates
            User user = student.getUser();
            if (user != null) {
                if (payload.containsKey("username")) {
                    String newUsername = asString(payload.get("username"));
                    if (newUsername != null && !newUsername.isBlank()) user.setUsername(newUsername);
                }
                if (payload.containsKey("email")) {
                    String newEmail = asString(payload.get("email"));
                    if (newEmail != null && !newEmail.equalsIgnoreCase(user.getEmail())) {
                        var clash = userRepo.findByEmail(newEmail);
                        if (clash.isPresent() && !clash.get().getUserId().equals(user.getUserId())) {
                            return ResponseEntity.badRequest().body(Map.of("error", "User with this email already exists."));
                        }
                        user.setEmail(newEmail);
                    }
                }
                if (payload.containsKey("password")) {
                    String newPassword = asString(payload.get("password"));
                    if (newPassword != null && !newPassword.isBlank()) {
                        user.setPassword(encoder.encode(newPassword));
                        user.setLastPasswordChange(LocalDateTime.now());
                    }
                }
                if (payload.containsKey("isActive")) user.setActive(asBool(payload.get("isActive"), user.isActive()));
                if (payload.containsKey("role")) user.setRole(orDefault(asString(payload.get("role")), user.getRole()));
                if (payload.containsKey("lastLogin")) user.setLastLogin(asLocalDateTime(payload.get("lastLogin")));
                if (payload.containsKey("sessionToken")) user.setSessionToken(asString(payload.get("sessionToken")));
                if (payload.containsKey("sessionExpiresAt")) user.setSessionExpiresAt(asLocalDateTime(payload.get("sessionExpiresAt")));
                if (payload.containsKey("sessionIpAddress")) user.setSessionIpAddress(asString(payload.get("sessionIpAddress")));
                if (payload.containsKey("sessionUserAgent")) user.setSessionUserAgent(asString(payload.get("sessionUserAgent")));
                if (payload.containsKey("permissions")) user.setPermissions(toStringArray(payload.get("permissions")));
                if (payload.containsKey("twoFactorEnabled")) user.setTwoFactorEnabled(asBool(payload.get("twoFactorEnabled"), user.isTwoFactorEnabled()));

                userRepo.save(user);
            }
            // Return the full loaded entity
            Optional<Student> reloaded = studentRepo.findByIdWithUser(id);
            if (reloaded.isPresent()) {
                return ResponseEntity.ok(reloaded.get());
            } else {
                return ResponseEntity.internalServerError().body(Map.of("error", "Updated but failed to reload"));
            }
        } catch (Exception e) {
            logger.error("Failed to update student", e);
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to update student",
                    "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // CREATE TEACHER (Full mapping, returns entity)
    // ===============================
    @PostMapping("/teacher")
    public ResponseEntity<?> createTeacher(@RequestBody Map<String, Object> payload) {
        if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "missing body"));
        try {
            // Required: email
            String email = asString(payload.get("email"));
            if (email == null || email.isBlank())
                return ResponseEntity.badRequest().body(Map.of("error", "Email is required"));
            if (userRepo.findByEmail(email).isPresent())
                return ResponseEntity.badRequest().body(Map.of("error", "User with this email already exists."));

            // Required: faculty
            UUID facultyId = asUuid(payload.get("faculty_id"));
            if (facultyId == null)
                return ResponseEntity.badRequest().body(Map.of("error", "faculty_id is required"));
            Faculty faculty = facultyRepo.findById(facultyId)
                    .orElseThrow(() -> new RuntimeException("Faculty not found"));

            // Create User
            User user = new User();
            user.setUsername(orDefault(asString(payload.get("username")), email.split("@")[0]));
            user.setEmail(email);
            user.setPassword(encoder.encode(orDefault(asString(payload.get("password")), "teacher")));
            user.setRole(orDefault(asString(payload.get("role")), "teacher"));
            user.setActive(asBool(payload.get("isActive"), true));
            user.setCreatedAt(LocalDateTime.now());
            user.setLastLogin(asLocalDateTime(payload.get("lastLogin")));
            user.setSessionToken(asString(payload.get("sessionToken")));
            user.setSessionExpiresAt(asLocalDateTime(payload.get("sessionExpiresAt")));
            user.setSessionIpAddress(asString(payload.get("sessionIpAddress")));
            user.setSessionUserAgent(asString(payload.get("sessionUserAgent")));
            user.setPermissions(toStringArray(payload.get("permissions")));
            user.setTwoFactorEnabled(asBool(payload.get("twoFactorEnabled"), false));
            user.setLastPasswordChange(LocalDateTime.now());
            userRepo.save(user);

            // Create Teacher
            Teacher t = new Teacher();
            t.setUser(user);
            t.setFaculty(faculty);

            t.setName(asString(payload.get("name")));
            t.setPosition(asString(payload.get("position")));
            t.setOffice(asString(payload.get("office")));
            t.setConsultation(asString(payload.get("consultation")));
            t.setPhone(asString(payload.get("phone")));
            t.setBirthDate(asLocalDate(payload.get("birthDate")));
            t.setNationality(asString(payload.get("nationality")));
            t.setConsentData(asString(payload.get("consentData")));     // Yes/No/null
            t.setConsentOffers(asString(payload.get("consentOffers"))); // Yes/No/null

            teacherRepo.save(t);
            Optional<Teacher> loaded = teacherRepo.findByIdWithUserAndFaculty(t.getTeacherId());
            if (loaded.isPresent()) {
                return ResponseEntity.ok(loaded.get());
            } else {
                return ResponseEntity.internalServerError().body(Map.of("error", "Created but failed to reload"));
            }
        } catch (Exception e) {
            logger.error("Failed to create teacher", e);
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to create teacher",
                    "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // UPDATE TEACHER (Full mapping, returns entity)
    // ===============================
    @PutMapping("/teacher/{id}")
    public ResponseEntity<?> updateTeacher(@PathVariable UUID id,
                                           @RequestBody Map<String, Object> payload) {
        if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "id is required"));
        if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "missing body"));
        try {
            UUID idNonNull = Objects.requireNonNull(id);
            Teacher t = teacherRepo.findByIdWithUserAndFaculty(idNonNull)
                .orElseThrow(() -> new RuntimeException("Teacher not found"));
            User user = t.getUser();

            // Faculty
            if (payload.containsKey("faculty_id")) {
                UUID facultyId = asUuid(payload.get("faculty_id"));
                if (facultyId != null) {
                    Faculty faculty = facultyRepo.findById(facultyId)
                            .orElseThrow(() -> new RuntimeException("Faculty not found"));
                    t.setFaculty(faculty);
                } else {
                    return ResponseEntity.badRequest().body(Map.of("error", "faculty_id is invalid"));
                }
            }

            // Teacher fields
            if (payload.containsKey("name")) t.setName(asString(payload.get("name")));
            if (payload.containsKey("position")) t.setPosition(asString(payload.get("position")));
            if (payload.containsKey("office")) t.setOffice(asString(payload.get("office")));
            if (payload.containsKey("consultation")) t.setConsultation(asString(payload.get("consultation")));
            if (payload.containsKey("phone")) t.setPhone(asString(payload.get("phone")));
            if (payload.containsKey("birthDate")) t.setBirthDate(asLocalDate(payload.get("birthDate")));
            if (payload.containsKey("nationality")) t.setNationality(asString(payload.get("nationality")));
            if (payload.containsKey("consentData")) t.setConsentData(asString(payload.get("consentData")));
            if (payload.containsKey("consentOffers")) t.setConsentOffers(asString(payload.get("consentOffers")));

            // User fields
            if (user != null) {
                if (payload.containsKey("email")) {
                    String newEmail = asString(payload.get("email"));
                    if (newEmail != null && !newEmail.equalsIgnoreCase(user.getEmail())) {
                        var clash = userRepo.findByEmail(newEmail);
                        if (clash.isPresent() && !clash.get().getUserId().equals(user.getUserId())) {
                            return ResponseEntity.badRequest().body(Map.of("error", "User with this email already exists."));
                        }
                        user.setEmail(newEmail);
                    }
                }
                if (payload.containsKey("username")) {
                    String newUsername = asString(payload.get("username"));
                    if (newUsername != null && !newUsername.isBlank()) user.setUsername(newUsername);
                }
                if (payload.containsKey("password")) {
                    String newPassword = asString(payload.get("password"));
                    if (newPassword != null && !newPassword.isBlank()) {
                        user.setPassword(encoder.encode(newPassword));
                        user.setLastPasswordChange(LocalDateTime.now());
                    }
                }
                if (payload.containsKey("role")) user.setRole(orDefault(asString(payload.get("role")), user.getRole()));
                if (payload.containsKey("isActive")) user.setActive(asBool(payload.get("isActive"), user.isActive()));
                if (payload.containsKey("lastLogin")) user.setLastLogin(asLocalDateTime(payload.get("lastLogin")));
                if (payload.containsKey("sessionToken")) user.setSessionToken(asString(payload.get("sessionToken")));
                if (payload.containsKey("sessionExpiresAt")) user.setSessionExpiresAt(asLocalDateTime(payload.get("sessionExpiresAt")));
                if (payload.containsKey("sessionIpAddress")) user.setSessionIpAddress(asString(payload.get("sessionIpAddress")));
                if (payload.containsKey("sessionUserAgent")) user.setSessionUserAgent(asString(payload.get("sessionUserAgent")));
                if (payload.containsKey("permissions")) user.setPermissions(toStringArray(payload.get("permissions")));
                if (payload.containsKey("twoFactorEnabled")) user.setTwoFactorEnabled(asBool(payload.get("twoFactorEnabled"), user.isTwoFactorEnabled()));

                userRepo.save(user);
            }

            teacherRepo.save(t);

            Optional<Teacher> reloaded = teacherRepo.findByIdWithUserAndFaculty(id);
            if (reloaded.isPresent()) {
                return ResponseEntity.ok(reloaded.get());
            } else {
                return ResponseEntity.internalServerError().body(Map.of("error", "Updated but failed to reload"));
            }
        } catch (Exception e) {
            logger.error("Failed to update teacher", e);
            return ResponseEntity.internalServerError().body(Map.of(
                    "error", "Failed to update teacher",
                    "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // DELETE STUDENT / TEACHER
    // ===============================
    @DeleteMapping("/student/{id}")
    public ResponseEntity<?> deleteStudent(@PathVariable UUID id) {
        if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "id is required"));
        UUID idNonNull = Objects.requireNonNull(id);
        return studentRepo.findById(idNonNull).map(student -> {
            UUID userId = student.getUser() != null ? student.getUser().getUserId() : null;
            studentRepo.delete(student);
            if (userId != null) userRepo.deleteById(userId);
            return ResponseEntity.ok(Map.of("message", "Student deleted successfully"));
        }).orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/teacher/{id}")
    public ResponseEntity<?> deleteTeacher(@PathVariable UUID id) {
        if (id == null) return ResponseEntity.badRequest().body(Map.of("error", "id is required"));
        UUID idNonNull = Objects.requireNonNull(id);
        return teacherRepo.findById(idNonNull).map(teacher -> {
            UUID userId = teacher.getUser() != null ? teacher.getUser().getUserId() : null;
            teacherRepo.delete(teacher);
            if (userId != null) userRepo.deleteById(userId);
            return ResponseEntity.ok(Map.of("message", "Teacher deleted successfully"));
        }).orElse(ResponseEntity.notFound().build());
    }

    // ===============================
    // GET ALL / ONE (entities with nested user & faculty)
    // ===============================
    @GetMapping("/students")
    public ResponseEntity<?> getAllStudents() {
        List<Student> students = studentRepo.findAllWithUserAndFaculty();
        return ResponseEntity.ok(students);
    }

    @GetMapping("/student/{id}")
    public ResponseEntity<?> getStudent(@PathVariable UUID id) {
        return studentRepo.findByIdWithUser(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/teachers")
    public ResponseEntity<?> getAllTeachers() {
        return ResponseEntity.ok(teacherRepo.findAllWithUserAndFaculty());
    }

    @GetMapping("/teacher/{id}")
    public ResponseEntity<?> getTeacherById(@PathVariable UUID id) {
        return teacherRepo.findByIdWithUserAndFaculty(id)
                .<ResponseEntity<?>>map(ResponseEntity::ok)
                .orElse(ResponseEntity.status(404).body(Map.of("error", "Teacher not found")));
    }

    // AdminUserController.java
    @GetMapping("/students/program/{programId}")
    public ResponseEntity<?> getStudentsByProgram(@PathVariable UUID programId) {
        try {
            List<Student> students = studentRepo.findAllByProgramIdWithUserAndFaculty(programId);
            // Always return a list (never null) to keep the frontend simple
            return ResponseEntity.ok(students == null ? List.of() : students);
        } catch (Exception e) {
            e.printStackTrace();
            return ResponseEntity.internalServerError().body(Map.of(
                "error", "Failed to fetch students for program",
                "details", e.getMessage()
            ));
        }
    }

    // ===============================
    // Helpers
    // ===============================
    private static String asString(Object v) {
        return v == null ? null : v.toString();
    }
    private static String orDefault(String v, String def) {
        return (v == null || v.isBlank()) ? def : v;
    }
    private static UUID asUuid(Object v) {
        try { return v == null ? null : UUID.fromString(v.toString()); }
        catch (Exception e) { return null; }
    }
    private static boolean asBool(Object v, boolean def) {
        if (v == null) return def;
        if (v instanceof Boolean b) return b;
        String s = v.toString().trim().toLowerCase();
        if (s.equals("true") || s.equals("1") || s.equals("yes")) return true;
        if (s.equals("false") || s.equals("0") || s.equals("no")) return false;
        return def;
    }
    private static LocalDate asLocalDate(Object v) {
        try { return v == null ? null : LocalDate.parse(v.toString()); }
        catch (Exception e) { return null; }
    }
    private static LocalDateTime asLocalDateTime(Object v) {
        try { return v == null ? null : LocalDateTime.parse(v.toString()); }
        catch (Exception e) { return null; }
    }
    private static String[] toStringArray(Object value) {
        if (value == null) return null;
        if (value instanceof List<?> list) {
            return list.stream().filter(Objects::nonNull).map(Object::toString).toArray(String[]::new);
        }
        if (value instanceof String s) {
            if (s.isBlank()) return new String[0];
            return Arrays.stream(s.split(","))
                    .map(String::trim)
                    .filter(x -> !x.isEmpty())
                    .toArray(String[]::new);
        }
        return new String[]{ value.toString() };
    }
}
