package com.example.controller;

import com.example.entity.Student;
import com.example.entity.User;
import com.example.repository.StudentRepository;
import com.example.repository.UserRepository;
import com.example.repository.SubjectGradeRepository;
import com.example.repository.SubjectStudentRepository;
import com.example.entity.SubjectStudentId;
import com.example.entity.SubjectStudent;
import com.example.service.EnrollmentPeriodService;
import com.example.entity.EnrollmentPeriod;
import com.example.repository.FinalExamTermEnrollmentRepository;
import com.example.entity.FinalExamTermEnrollment;
import java.util.UUID;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;
import org.springframework.web.bind.annotation.RequestParam;

import java.util.*;
import java.util.Objects;
import java.time.*;
import java.time.temporal.ChronoUnit;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/api/students")
public class StudentController {

    private final StudentRepository studentRepository;
    private final UserRepository userRepository;
    private final SubjectGradeRepository gradeRepository;
    private final SubjectStudentRepository subjectStudentRepository;
    private final FinalExamTermEnrollmentRepository finalExamEnrollmentRepository;
    private final com.example.repository.ScheduleUnitEnrollmentRepository scheduleUnitEnrollmentRepository;
    private final EnrollmentPeriodService enrollmentPeriodService;
    
    public StudentController(StudentRepository studentRepository,
                             UserRepository userRepository,
                             SubjectGradeRepository gradeRepository,
                             SubjectStudentRepository subjectStudentRepository,
                             FinalExamTermEnrollmentRepository finalExamEnrollmentRepository,
                             com.example.repository.ScheduleUnitEnrollmentRepository scheduleUnitEnrollmentRepository,
                             EnrollmentPeriodService enrollmentPeriodService) {
        this.studentRepository = studentRepository;
        this.userRepository = userRepository;
        this.gradeRepository = gradeRepository;
        this.subjectStudentRepository = subjectStudentRepository;
        this.finalExamEnrollmentRepository = finalExamEnrollmentRepository;
        this.scheduleUnitEnrollmentRepository = scheduleUnitEnrollmentRepository;
        this.enrollmentPeriodService = enrollmentPeriodService;
    }

    private static final Logger logger = LoggerFactory.getLogger(StudentController.class);

    /**
     * GET /api/students/me
     * Return the authenticated student's full profile (Student entity)
     */
    @GetMapping("/me")
    public ResponseEntity<?> getMyProfile(Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) {
                return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));
            }

            logger.debug("Fetching profile for auth: {}", auth.getName());

            String emailOrUsername = auth.getName();
            Optional<User> userOpt = userRepository.findByEmail(emailOrUsername);
            if (userOpt.isEmpty()) userOpt = userRepository.findByUsername(emailOrUsername);
            User user = userOpt.orElseThrow(() -> new RuntimeException("User not found"));

            Objects.requireNonNull(user.getUserId(), "userId is null");
            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student not found"));

            return ResponseEntity.ok(student);
        } catch (Exception e) {
            logger.error("Error fetching profile for authenticated user", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/students/me/grades
     * Optional query param: periodId (UUID)
     */
    @GetMapping("/me/grades")
    public ResponseEntity<?> getMyGrades(@RequestParam(name = "periodId", required = false) UUID periodId, Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));

            logger.debug("Fetching grades for auth: {}, periodId: {}", auth.getName(), periodId);

            String emailOrUsername = auth.getName();
            var userOpt = userRepository.findByEmail(emailOrUsername);
            if (userOpt.isEmpty()) userOpt = userRepository.findByUsername(emailOrUsername);
            var user = userOpt.orElseThrow(() -> new RuntimeException("User not found"));

            var student = studentRepository.findByUser_UserId(user.getUserId()).orElseThrow(() -> new RuntimeException("Student not found"));

            List<?> grades;
            if (periodId == null) {
                // choose default period (prefer open period for this student, otherwise most recent)
                EnrollmentPeriod defaultPeriod = enrollmentPeriodService.getDefaultPeriodForStudent(student, EnrollmentPeriod.EnrollmentType.subject);
                if (defaultPeriod != null) {
                    Objects.requireNonNull(defaultPeriod.getPeriodId(), "default periodId is null");
                    Objects.requireNonNull(student.getStudentId(), "studentId is null");
                    grades = gradeRepository.findByStudent_StudentIdAndPeriod_PeriodId(student.getStudentId(), defaultPeriod.getPeriodId());
                } else {
                    Objects.requireNonNull(student.getStudentId(), "studentId is null");
                    grades = gradeRepository.findByStudent_StudentId(student.getStudentId());
                }
            } else {
                Objects.requireNonNull(periodId, "periodId is null");
                Objects.requireNonNull(student.getStudentId(), "studentId is null");
                grades = gradeRepository.findByStudent_StudentIdAndPeriod_PeriodId(student.getStudentId(), periodId);
            }

            // Filter grades: only include grades for which the student has an admin-approved SubjectStudent
            try {
                List<?> raw = grades;
                List<Object> filtered = new ArrayList<>();
                for (Object o : raw) {
                    if (!(o instanceof com.example.entity.SubjectGrade)) {
                        // unknown type, keep it as-is
                        filtered.add(o);
                        continue;
                    }
                    com.example.entity.SubjectGrade g = (com.example.entity.SubjectGrade) o;

                    // Defensive checks: subject and period must be present to match a SubjectStudent
                    if (g.getSubject() == null) {
                        logger.debug("Skipping grade id={} because subject is null", g.getGradeId());
                        continue;
                    }
                    if (g.getPeriod() == null) {
                        logger.debug("Skipping grade id={} because grade.period is null", g.getGradeId());
                        continue;
                    }

                    UUID subjId = g.getSubject().getSubjectId();
                    UUID gradePeriodId = g.getPeriod().getPeriodId();

                    if (subjId == null || gradePeriodId == null) {
                        logger.debug("Skipping grade id={} due to null subjId or periodId", g.getGradeId());
                        continue;
                    }

                    try {
                        SubjectStudentId ssid = new SubjectStudentId(subjId, student.getStudentId(), gradePeriodId);
                        Optional<SubjectStudent> ssOpt = subjectStudentRepository.findById(ssid);
                        if (ssOpt.isPresent() && ssOpt.get().getApprovedAt() != null) {
                            filtered.add(g);
                        } else {
                            logger.debug("Dropping grade for subject {} because SubjectStudent not approved (period {})", subjId, gradePeriodId);
                        }
                    } catch (Exception ex) {
                        logger.warn("Error checking SubjectStudent for grade (subject={}, period={}), skipping grade", subjId, gradePeriodId, ex);
                    }
                }

                return ResponseEntity.ok(filtered);
            } catch (Exception e) {
                logger.warn("Failed to apply SubjectStudent approval filter on grades, returning unfiltered list", e);
                return ResponseEntity.ok(grades);
            }
        } catch (Exception e) {
            logger.error("Error fetching grades for authenticated user", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * GET /api/students/me/final-terms
     * Return final exam terms the authenticated student is enrolled in (optional `periodId` filter)
     */
    @GetMapping("/me/final-terms")
    public ResponseEntity<?> getMyFinalTerms(@RequestParam(name = "periodId", required = false) UUID periodId, Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));

            String emailOrUsername = auth.getName();
            var userOpt = userRepository.findByEmail(emailOrUsername);
            if (userOpt.isEmpty()) userOpt = userRepository.findByUsername(emailOrUsername);
            var user = userOpt.orElseThrow(() -> new RuntimeException("User not found"));

            var student = studentRepository.findByUser_UserId(user.getUserId()).orElseThrow(() -> new RuntimeException("Student not found"));

            List<FinalExamTermEnrollment> enrollments = finalExamEnrollmentRepository.findByStudent_StudentId(student.getStudentId());
            if (enrollments == null) enrollments = Collections.emptyList();

            List<Map<String, Object>> terms = new ArrayList<>();
            for (FinalExamTermEnrollment e : enrollments) {
                if (e == null || e.getTerm() == null) continue;
                if (periodId != null) {
                    if (e.getTerm().getPeriod() == null || !periodId.equals(e.getTerm().getPeriod().getPeriodId())) continue;
                }
                var t = e.getTerm();
                Map<String, Object> dto = new HashMap<>();
                dto.put("termId", t.getTermId() != null ? t.getTermId().toString() : null);
                dto.put("examDate", t.getExamDate() != null ? t.getExamDate().toString() : null);
                dto.put("startTime", t.getStartTime() != null ? t.getStartTime().toString() : null);
                dto.put("endTime", t.getEndTime() != null ? t.getEndTime().toString() : null);
                dto.put("capacity", t.getCapacity());
                dto.put("additionalInfo", t.getAdditionalInfo());
                dto.put("isActive", t.isActive());
                if (t.getSubject() != null) {
                    Map<String, Object> subj = new HashMap<>();
                    subj.put("subjectId", t.getSubject().getSubjectId() != null ? t.getSubject().getSubjectId().toString() : null);
                    subj.put("name", t.getSubject().getName());
                    subj.put("code", t.getSubject().getCode());
                    dto.put("subject", subj);
                }
                if (t.getTeacher() != null) {
                    Map<String, Object> teacher = new HashMap<>();
                    teacher.put("teacherId", t.getTeacher().getTeacherId() != null ? t.getTeacher().getTeacherId().toString() : null);
                    teacher.put("name", t.getTeacher().getName());
                    dto.put("teacher", teacher);
                }
                if (t.getRoom() != null) {
                    Map<String, Object> room = new HashMap<>();
                    room.put("roomId", t.getRoom().getRoomId() != null ? t.getRoom().getRoomId().toString() : null);
                    room.put("name", t.getRoom().getName());
                    dto.put("room", room);
                }
                terms.add(dto);
            }

            return ResponseEntity.ok(terms);
        } catch (Exception e) {
            logger.error("Error fetching final terms for authenticated user", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    // ======================================
    // 🔹 GET nearest upcoming class for authenticated student
    // ======================================
    @GetMapping("/me/next-class")
    public ResponseEntity<?> getMyNextClass(@RequestParam(name = "periodId", required = false) UUID periodId, Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));

            String username = auth.getName();
            var userOpt = userRepository.findByEmail(username);
            if (userOpt.isEmpty()) userOpt = userRepository.findByUsername(username);
            var user = userOpt.orElseThrow(() -> new RuntimeException("User not found"));
            var student = studentRepository.findByUser_UserId(user.getUserId()).orElseThrow(() -> new RuntimeException("Student not found"));

            List<com.example.entity.ScheduleUnitEnrollment> enrollments = scheduleUnitEnrollmentRepository
                    .findByStudent_StudentIdAndStatusOrderByEnrolledAtDesc(student.getStudentId(), com.example.entity.ScheduleUnitEnrollment.EnrollmentStatus.active);

            LocalDateTime now = LocalDateTime.now();
            LocalDateTime best = null;
            com.example.entity.ScheduleUnit bestUnit = null;

            for (com.example.entity.ScheduleUnitEnrollment e : enrollments) {
                if (e == null || e.getScheduleUnit() == null) continue;
                com.example.entity.ScheduleUnit u = e.getScheduleUnit();

                if (periodId != null) {
                    if (u.getPeriod() == null || !periodId.equals(u.getPeriod().getPeriodId())) continue;
                }

                LocalDateTime candidate = null;
                if (u.getStartTime() != null) {
                    candidate = u.getStartTime().toLocalDateTime();
                    // if the stored startTime is in the past, but we have a dayOfWeek, compute next weekly occurrence
                    if (candidate.isBefore(now) && u.getDayOfWeek() != null) {
                        // extract time-of-day
                        LocalTime t = candidate.toLocalTime();
                        Integer weekday = parseDayOfWeek(u.getDayOfWeek());
                        if (weekday != null) {
                            candidate = nextDateForWeekday(weekday, t, now);
                        }
                    }
                } else if (u.getDayOfWeek() != null && u.getStartTime() != null) {
                    // fallback: use time part of startTime with dayOfWeek
                    LocalTime t = u.getStartTime().toLocalDateTime().toLocalTime();
                    Integer weekday = parseDayOfWeek(u.getDayOfWeek());
                    if (weekday != null) candidate = nextDateForWeekday(weekday, t, now);
                }

                if (candidate == null) continue;
                if (candidate.isBefore(now)) continue;

                if (best == null || ChronoUnit.MILLIS.between(now, candidate) < ChronoUnit.MILLIS.between(now, best)) {
                    best = candidate;
                    bestUnit = u;
                }
            }

            if (bestUnit == null) return ResponseEntity.ok(Collections.emptyMap());

            Map<String, Object> dto = new HashMap<>();
            dto.put("start", best.toString());
            dto.put("dayOfWeek", bestUnit.getDayOfWeek());
            dto.put("room", bestUnit.getRoom() != null ? bestUnit.getRoom().getName() : null);
            dto.put("teacher", bestUnit.getTeacher() != null ? bestUnit.getTeacher().getName() : null);
            dto.put("subject", bestUnit.getSubject() != null ? bestUnit.getSubject().getName() : null);
            dto.put("scheduleUnitId", bestUnit.getScheduleUnitId() != null ? bestUnit.getScheduleUnitId().toString() : null);

            return ResponseEntity.ok(dto);
        } catch (Exception ex) {
            logger.error("Error computing next class for student", ex);
            return ResponseEntity.status(500).body(Map.of("error", ex.getMessage()));
        }
    }

    // ======================================
    // 🔹 GET nearest upcoming final term for authenticated student
    // ======================================
    @GetMapping("/me/next-final-term")
    public ResponseEntity<?> getMyNextFinalTerm(@RequestParam(name = "periodId", required = false) UUID periodId, Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error", "Unauthorized"));

            String username = auth.getName();
            var userOpt = userRepository.findByEmail(username);
            if (userOpt.isEmpty()) userOpt = userRepository.findByUsername(username);
            var user = userOpt.orElseThrow(() -> new RuntimeException("User not found"));
            var student = studentRepository.findByUser_UserId(user.getUserId()).orElseThrow(() -> new RuntimeException("Student not found"));

            List<FinalExamTermEnrollment> enrollments = finalExamEnrollmentRepository.findByStudent_StudentId(student.getStudentId());
            LocalDateTime now = LocalDateTime.now();
            LocalDateTime best = null;
            com.example.entity.FinalExamTerm bestTerm = null;

            for (FinalExamTermEnrollment e : enrollments) {
                if (e == null || e.getTerm() == null) continue;
                com.example.entity.FinalExamTerm t = e.getTerm();
                if (periodId != null) {
                    if (t.getPeriod() == null || !periodId.equals(t.getPeriod().getPeriodId())) continue;
                }
                if (t.getExamDate() == null) continue;
                LocalTime tm = t.getStartTime() != null ? t.getStartTime() : LocalTime.MIDNIGHT;
                LocalDateTime candidate = LocalDateTime.of(t.getExamDate(), tm);
                if (candidate.isBefore(now)) continue;
                if (best == null || ChronoUnit.MILLIS.between(now, candidate) < ChronoUnit.MILLIS.between(now, best)) {
                    best = candidate;
                    bestTerm = t;
                }
            }

            if (bestTerm == null) return ResponseEntity.ok(Collections.emptyMap());

            Map<String, Object> dto = new HashMap<>();
            dto.put("termId", bestTerm.getTermId() != null ? bestTerm.getTermId().toString() : null);
            dto.put("examDate", best.toLocalDate().toString());
            dto.put("startTime", best.toLocalTime().toString());
            dto.put("subject", bestTerm.getSubject() != null ? bestTerm.getSubject().getName() : null);
            dto.put("teacher", bestTerm.getTeacher() != null ? bestTerm.getTeacher().getName() : null);
            dto.put("room", bestTerm.getRoom() != null ? bestTerm.getRoom().getName() : null);

            return ResponseEntity.ok(dto);
        } catch (Exception ex) {
            logger.error("Error computing next final term for student", ex);
            return ResponseEntity.status(500).body(Map.of("error", ex.getMessage()));
        }
    }

    // Helper: parse day string (e.g., "monday" or "1" or "MON") into 0=Sunday..6=Saturday
    private Integer parseDayOfWeek(String d) {
        if (d == null) return null;
        String x = d.trim().toLowerCase();
        try {
            int n = Integer.parseInt(x);
            if (n >= 0 && n <= 6) return n;
        } catch (Exception ignored) {}
        if (x.startsWith("mon")) return 1;
        if (x.startsWith("tue")) return 2;
        if (x.startsWith("wed")) return 3;
        if (x.startsWith("thu")) return 4;
        if (x.startsWith("fri")) return 5;
        if (x.startsWith("sat")) return 6;
        if (x.startsWith("sun")) return 0;
        return null;
    }

    private LocalDateTime nextDateForWeekday(int weekdayZeroSun, LocalTime timeOfDay, LocalDateTime now) {
        // Java DayOfWeek: MONDAY=1 .. SUNDAY=7; convert
        int targetJavaDow = (weekdayZeroSun == 0) ? 7 : weekdayZeroSun; // 0->7
        DayOfWeek target = DayOfWeek.of(targetJavaDow);
        LocalDate candidate = now.toLocalDate();
        for (int i = 0; i < 8; i++) {
            DayOfWeek dow = candidate.getDayOfWeek();
            if (dow == target) {
                LocalDateTime dt = LocalDateTime.of(candidate, timeOfDay);
                if (!dt.isBefore(now)) return dt;
            }
            candidate = candidate.plusDays(1);
        }
        return null;
    }
}
