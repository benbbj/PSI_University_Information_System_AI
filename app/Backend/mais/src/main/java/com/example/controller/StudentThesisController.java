package com.example.controller;

import com.example.entity.Student;
import com.example.entity.Thesis;
import com.example.repository.StudentRepository;
import com.example.repository.ThesisRepository;
import com.example.service.EnrollmentPeriodService;
import com.example.entity.EnrollmentPeriod;
import com.example.repository.ThesisStudentRepository;
import com.example.repository.UserRepository;
import com.example.entity.ThesisStudent;
import com.example.entity.User;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.security.core.Authentication;

import java.util.*;
import java.util.stream.Collectors;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/student/thesis")
public class StudentThesisController {

    @Autowired
    private ThesisRepository thesisRepository;

    @Autowired
    private ThesisStudentRepository thesisStudentRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EnrollmentPeriodService enrollmentPeriodService;

    private static final Logger logger = LoggerFactory.getLogger(StudentThesisController.class);

    // GET /student/thesis/available
    @GetMapping("/available")
    public ResponseEntity<?> getAvailableTheses(@RequestParam(name = "periodId", required = false) UUID periodId, Authentication auth) {
        try {
            List<Thesis> theses = thesisRepository.findByStatus("Available");

            // If no explicit period requested, try to determine student's default period
            EnrollmentPeriod chosen = null;
            if (periodId != null) {
                // fetch by id via repository
                try {
                    chosen = enrollmentPeriodService.getMostRecentPeriodByType(EnrollmentPeriod.EnrollmentType.subject);
                } catch (Exception ignored) {}
            } else if (auth != null && auth.getName() != null) {
                // try to find student and default period
                String emailOrUsername = auth.getName();
                Optional<User> userOpt = userRepository.findByEmail(emailOrUsername);
                if (userOpt.isEmpty()) userOpt = userRepository.findByUsername(emailOrUsername);
                if (userOpt.isPresent()) {
                    var user = userOpt.get();
                    var student = studentRepository.findByUser_UserId(user.getUserId()).orElse(null);
                    if (student != null) chosen = enrollmentPeriodService.getDefaultPeriodForStudent(student, EnrollmentPeriod.EnrollmentType.subject);
                }
            }

            final EnrollmentPeriod finalChosen = chosen;
            List<Map<String, Object>> dto = theses.stream()
                    .filter(t -> {
                        if (finalChosen == null) return true;
                        return t == null || t.getPeriod() == null || (t.getPeriod() != null && Objects.equals(finalChosen.getPeriodId(), t.getPeriod().getPeriodId()));
                    })
                    .map(this::mapThesisToDTO)
                    .collect(Collectors.toList());

            return ResponseEntity.ok(dto);
        } catch (Exception e) {
            logger.error("Error fetching available theses", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // GET /student/thesis/my
    @GetMapping("/my")
    public ResponseEntity<?> getMyThesis(Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            String emailOrUsername = auth.getName();
            Optional<User> userOpt = userRepository.findByEmail(emailOrUsername);
            if (userOpt.isEmpty()) userOpt = userRepository.findByUsername(emailOrUsername);
            User user = userOpt.orElseThrow(() -> new RuntimeException("User not found"));

            Objects.requireNonNull(user.getUserId(), "userId is null");
            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student not found"));

            List<ThesisStudent> my = thesisStudentRepository.findByStudentId(student.getStudentId());
            if (my == null || my.isEmpty()) {
                return ResponseEntity.ok(null);
            }

            // pick primary thesis (isPrimary == true) or first
            ThesisStudent primary = my.stream().filter(ts -> Boolean.TRUE.equals(ts.getIsPrimary())).findFirst().orElse(my.get(0));
            Thesis thesis = primary != null ? primary.getThesis() : null;
            if (primary == null) {
                return ResponseEntity.ok(null);
            }
            Map<String, Object> dto = mapThesisToDTO(thesis);
            // attach student's role info
            dto.put("myRole", primary.getRole());
            dto.put("assignedAt", primary.getAssignedAt() != null ? primary.getAssignedAt().toString() : null);
            return ResponseEntity.ok(dto);
        } catch (Exception e) {
            logger.error("Error fetching student's thesis", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    private Map<String, Object> mapThesisToDTO(Thesis thesis) {
        Map<String, Object> dto = new HashMap<>();
        if (thesis == null) return dto;
        dto.put("thesisId", thesis.getThesisId() != null ? thesis.getThesisId().toString() : null);
        dto.put("title", thesis.getTitle());
        dto.put("subtitle", thesis.getSubtitle());
        dto.put("type", thesis.getType());
        dto.put("description", thesis.getDescription());
        dto.put("instructions", thesis.getInstructions());
        dto.put("keywords", thesis.getKeywords());
        dto.put("abstract", thesis.getAbstract_());
        dto.put("status", thesis.getStatus());
        dto.put("deadline", thesis.getDeadline() != null ? thesis.getDeadline().toString() : null);

        if (thesis.getSupervisor() != null) {
            dto.put("supervisorId", thesis.getSupervisor().getTeacherId() != null ? thesis.getSupervisor().getTeacherId().toString() : null);
            dto.put("supervisorName", thesis.getSupervisor().getName());
        }
        if (thesis.getConsultant() != null) {
            dto.put("consultantId", thesis.getConsultant().getTeacherId() != null ? thesis.getConsultant().getTeacherId().toString() : null);
            dto.put("consultantName", thesis.getConsultant().getName());
        }
        if (thesis.getOpponent() != null) {
            dto.put("opponentId", thesis.getOpponent().getTeacherId() != null ? thesis.getOpponent().getTeacherId().toString() : null);
            dto.put("opponentName", thesis.getOpponent().getName());
        }

        if (thesis.getFaculty() != null) {
            dto.put("facultyId", thesis.getFaculty().getFacultyId() != null ? thesis.getFaculty().getFacultyId().toString() : null);
            dto.put("facultyName", thesis.getFaculty().getName());
        }
        if (thesis.getProgram() != null) {
            dto.put("programId", thesis.getProgram().getProgramId() != null ? thesis.getProgram().getProgramId().toString() : null);
            dto.put("programName", thesis.getProgram().getName());
        }

        List<ThesisStudent> thesisStudents = thesis.getThesisId() != null ? thesisStudentRepository.findByThesisId(thesis.getThesisId()) : Collections.emptyList();
        dto.put("students", thesisStudents.stream().filter(Objects::nonNull).map(ts -> Map.of(
                "studentId", ts.getStudent() != null && ts.getStudent().getStudentId() != null ? ts.getStudent().getStudentId().toString() : null,
                "studentName", ts.getStudent() != null ? ts.getStudent().getName() : null,
                "role", ts.getRole(),
                "isPrimary", ts.getIsPrimary()
        )).collect(Collectors.toList()));

        return dto;
    }
}
