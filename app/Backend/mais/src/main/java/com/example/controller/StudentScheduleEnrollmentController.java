package com.example.controller;

import com.example.entity.*;
import com.example.repository.*;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.Authentication;
import org.springframework.web.bind.annotation.*;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.time.LocalDateTime;
import java.util.*;
import java.util.stream.Collectors;

@RestController
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RequestMapping("/student/schedule-enrollment")
public class StudentScheduleEnrollmentController {

    @Autowired
    private ScheduleEnrollmentRepository scheduleEnrollmentRepository;

    @Autowired
    private StudentRepository studentRepository;

    @Autowired
    private ScheduleUnitRepository scheduleUnitRepository;

    @Autowired
    private SubjectRepository subjectRepository;

    @Autowired
    private UserRepository userRepository;

    @Autowired
    private EnrollmentRepository enrollmentRepository;

    @Autowired
    private PeriodRepository periodRepository;

    @Autowired
    private YearEnrollmentRepository yearEnrollmentRepository;

    

    @Autowired
    private SubjectEnrollmentRequestRepository subjectEnrollmentRequestRepository;

    @Autowired
    private SubjectStudentRepository subjectStudentRepository;

    private static final Logger logger = LoggerFactory.getLogger(StudentScheduleEnrollmentController.class);

    /**
     * Get active schedule enrollment periods for current student
     */
    @GetMapping("/active-periods")
    public ResponseEntity<?> getActivePeriods(Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
            String emailOrUsername = auth.getName();
            Optional<User> userOpt = userRepository.findByEmail(emailOrUsername);
            if (userOpt.isEmpty()) {
                userOpt = userRepository.findByUsername(emailOrUsername);
            }
            User user = userOpt.orElseThrow(() -> new RuntimeException("User not found: " + emailOrUsername));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student not found"));
                // Get active schedule_unit enrollment windows
                UUID studentProgramId = student.getProgram() != null ? student.getProgram().getProgramId() : null;

                // Load student's confirmed year enrollments and choose the most recent confirmed one.
                // If none exist, fall back to the student's `currentYearOfStudy` and `currentSemester`.
                List<com.example.entity.YearEnrollment> confirmedYears = yearEnrollmentRepository.findByStudent_StudentId(student.getStudentId()).stream()
                        .filter(ye -> ye != null && ye.getStatus() == com.example.entity.YearEnrollment.EnrollmentStatus.confirmed)
                        .sorted(Comparator.comparing(ye -> ye.getConfirmedAt() != null ? ye.getConfirmedAt() : LocalDateTime.MIN))
                        .collect(Collectors.toList());

                boolean hasConfirmed = confirmedYears != null && !confirmedYears.isEmpty();
                com.example.entity.YearEnrollment chosenYearEnrollment = hasConfirmed ? confirmedYears.get(confirmedYears.size() - 1) : null;
                Integer fallbackYear = null;
                com.example.entity.YearEnrollment.Semester fallbackSemester = null;
                if (!hasConfirmed) {
                    // Use student's current year/semester as a permissive fallback
                    fallbackYear = student.getCurrentYearOfStudy();
                    if (student.getCurrentSemester() != null) {
                        try { fallbackSemester = com.example.entity.YearEnrollment.Semester.valueOf(student.getCurrentSemester()); } catch (Exception ex) { fallbackSemester = null; }
                    }
                    // If student has no fallback data, deny access
                    if (fallbackYear == null && fallbackSemester == null) {
                        return ResponseEntity.status(403).body(Map.of("error", "Student must complete year enrollment (zápis na štúdium) before accessing schedule enrollment"));
                    }
                }
                // Make final copies for use inside lambdas/streams
                final com.example.entity.YearEnrollment.Semester finalFallbackSemester = fallbackSemester;
                final com.example.entity.YearEnrollment finalChosenYearEnrollment = chosenYearEnrollment;
                final String finalChosenAcademicYear = hasConfirmed && finalChosenYearEnrollment != null ? finalChosenYearEnrollment.getAcademicYear() : null;
                final com.example.entity.YearEnrollment.Semester finalChosenTargetSemester = hasConfirmed && finalChosenYearEnrollment != null ? finalChosenYearEnrollment.getTargetSemester() : null;
                final Integer finalChosenTargetYear = hasConfirmed && finalChosenYearEnrollment != null ? finalChosenYearEnrollment.getTargetYearOfStudy() : null;

                // Prefer in-progress enrollments first (schedule_unit). Use Enrollment windows and their Periods.
                List<Enrollment> inProgress = enrollmentRepository.findByEnrollmentTypeAndIsActiveTrueOrderByStartDateDesc(Enrollment.EnrollmentType.schedule_unit);
                List<Enrollment> activeEnrollments;
                if (inProgress != null && !inProgress.isEmpty()) {
                    activeEnrollments = inProgress.stream().filter(e -> {
                        if (e.getProgram() != null && !Objects.equals(e.getProgram().getProgramId(), studentProgramId)) return false;
                        // If we have a confirmed YearEnrollment, require academic year+semester to match. Otherwise use student's fallback semester (if provided).
                        Period pr = e.getPeriod();
                            if (hasConfirmed) {
                                if (pr == null) return false;
                                if (!Objects.equals(pr.getAcademicYear(), finalChosenAcademicYear)) return false;
                                if (pr.getSemester() != null && finalChosenTargetSemester != null) {
                                    try { if (!pr.getSemester().name().equals(finalChosenTargetSemester.name())) return false; } catch (Exception ex) { return false; }
                                }
                                return true;
                            } else {
                            if (pr == null) return true;
                            if (finalFallbackSemester != null && pr.getSemester() != null) {
                                try { if (!pr.getSemester().name().equals(finalFallbackSemester.name())) return false; } catch (Exception ex) { }
                            }
                            return true;
                        }
                    }).collect(Collectors.toList());
                } else {
                    List<Enrollment> allEnrollments = enrollmentRepository.findByEnrollmentTypeOrderByStartDateDesc(Enrollment.EnrollmentType.schedule_unit);
                    // Debug: log all schedule_unit enrollments and filtering decisions
                    List<Enrollment> candidateEnrollments = allEnrollments.stream()
                        .collect(Collectors.toList());
                    if (candidateEnrollments != null) {
                        logger.debug("studentId={} candidateScheduleEnrollmentsCount={} hasConfirmed={}", student.getStudentId(), (candidateEnrollments!=null?candidateEnrollments.size():0), hasConfirmed);
                        for (Enrollment cp : candidateEnrollments) {
                            Period pr = cp.getPeriod();
                            logger.debug("candidateEnrollment id={} name={} periodId={} academicYear={} yearOfStudy={} program={} isActive={}", cp.getEnrollmentId(), cp.getName(), (pr!=null?pr.getPeriodId():null), (pr!=null?pr.getAcademicYear():null), cp.getYearOfStudy(), (cp.getProgram()!=null?cp.getProgram().getProgramId():null), cp.isActive());
                        }
                    }

                    // Evaluate each candidate against chosen YearEnrollment and log include/exclude reason
                    activeEnrollments = new ArrayList<>();
                    if (candidateEnrollments != null) {
                        for (Enrollment e : candidateEnrollments) {
                            Period pr = e.getPeriod();
                            String reason = "";
                            if (!e.isActive()) {
                                reason = "excluded: not active";
                            } else if (e.getProgram() != null && !Objects.equals(e.getProgram().getProgramId(), studentProgramId)) {
                                reason = "excluded: program mismatch";
                            } else {
                                // Decide match based on confirmed YearEnrollment or fallback student data
                                boolean matches = true;
                                if (hasConfirmed) {
                                    if (pr == null) matches = false;
                                    else {
                                        if (!Objects.equals(pr.getAcademicYear(), finalChosenAcademicYear)) matches = false;
                                        if (pr.getSemester() != null && finalChosenTargetSemester != null) {
                                            try { if (!pr.getSemester().name().equals(finalChosenTargetSemester.name())) matches = false; } catch (Exception ex) { matches = false; }
                                        }
                                    }
                                } else {
                                    if (pr != null && finalFallbackSemester != null && pr.getSemester() != null) {
                                        try { if (!pr.getSemester().name().equals(finalFallbackSemester.name())) matches = false; } catch (Exception ex) { }
                                    }
                                }
                                if (!matches) reason = "excluded: does not match student's confirmed yearEnrollment (academic year/semester/year)";
                                else reason = "included: matches student's confirmed yearEnrollment or fallback";
                            }
                            logger.debug("periodDecision enrollmentId={} periodId={} name={} reason={}", e.getEnrollmentId(), (pr!=null?pr.getPeriodId():null), e.getName(), reason);
                            if (reason.startsWith("included")) activeEnrollments.add(e);
                        }
                    }
                }

                // Debug: log confirmed years and period matching attempts
                logger.debug("studentId={} confirmedYearsCount={}", student.getStudentId(), (confirmedYears!=null?confirmedYears.size():0));
                if (confirmedYears != null) {
                    for (com.example.entity.YearEnrollment ye : confirmedYears) {
                        if (ye == null) continue;
                        logger.debug("confirmedYear -> academicYear={} targetYear={} targetSemester={} status={}", ye.getAcademicYear(), ye.getTargetYearOfStudy(), ye.getTargetSemester(), ye.getStatus());
                    }
                }

                // Enforce: student must have a confirmed year enrollment for the period's academic year/target year/semester
            // Enforce: student must have a confirmed year enrollment for the period's academic year/target year/semester
            List<Period> filtered = new ArrayList<>();
            for (Enrollment e : activeEnrollments) {
                Period p = e.getPeriod();
                boolean allowed = false;
                // if enrollment scoped to yearOfStudy, require a matching YearEnrollment
                if (e.getYearOfStudy() != null) {
                    Optional<com.example.entity.YearEnrollment> ye = yearEnrollmentRepository.findExistingEnrollment(
                            student.getStudentId(), p.getAcademicYear(), e.getYearOfStudy(), com.example.entity.YearEnrollment.Semester.valueOf(p.getSemester().name())
                    );
                    if (ye.isPresent() && ye.get().getStatus() == com.example.entity.YearEnrollment.EnrollmentStatus.confirmed) allowed = true;
                } else {
                    // If enrollment not scoped to year, check any confirmed year enrollment for the academic year
                    List<com.example.entity.YearEnrollment> ylist = yearEnrollmentRepository.findByStudent_StudentId(student.getStudentId());
                    for (com.example.entity.YearEnrollment ye : ylist) {
                        if (Objects.equals(ye.getAcademicYear(), p.getAcademicYear()) && ye.getStatus() == com.example.entity.YearEnrollment.EnrollmentStatus.confirmed) {
                            allowed = true; break;
                        }
                    }
                }
                if (allowed) filtered.add(p);
            }

            // If no matching schedule periods found, create a temporary Period + Enrollment for this student's confirmed year enrollment
            if (filtered.isEmpty()) {
                logger.warn("No matching schedule periods found for student {} and chosenYear {}. Creating temporary schedule period.", student.getStudentId(), finalChosenAcademicYear);
                Period tempPeriod = new Period();
                tempPeriod.setName("Auto-created schedule period - " + (finalChosenAcademicYear != null ? finalChosenAcademicYear : "unknown") + " " + (finalChosenTargetSemester!=null?finalChosenTargetSemester.name():""));
                tempPeriod.setAcademicYear(finalChosenAcademicYear != null ? finalChosenAcademicYear : "unknown");
                if (finalChosenTargetSemester != null) {
                    try { tempPeriod.setSemester(Period.Semester.valueOf(finalChosenTargetSemester.name())); } catch (Exception ex) { tempPeriod.setSemester(Period.Semester.Winter); }
                } else {
                    tempPeriod.setSemester(Period.Semester.Winter);
                }
                tempPeriod.setInProgress(false);
                tempPeriod.setCreatedAt(LocalDateTime.now());
                tempPeriod.setUpdatedAt(LocalDateTime.now());
                periodRepository.save(tempPeriod);

                Enrollment tempEnroll = new Enrollment();
                tempEnroll.setName("Auto-created schedule enrollment - " + (finalChosenAcademicYear != null ? finalChosenAcademicYear : "unknown"));
                tempEnroll.setEnrollmentType(Enrollment.EnrollmentType.schedule_unit);
                tempEnroll.setPeriod(tempPeriod);
                tempEnroll.setYearOfStudy(finalChosenTargetYear);
                tempEnroll.setProgram(student.getProgram());
                tempEnroll.setStartDate(LocalDateTime.now().minusDays(1));
                tempEnroll.setEndDate(LocalDateTime.now().plusDays(30));
                tempEnroll.setActive(true);
                tempEnroll.setCreatedAt(LocalDateTime.now());
                tempEnroll.setUpdatedAt(LocalDateTime.now());
                enrollmentRepository.save(tempEnroll);

                filtered.add(tempPeriod);
            }

            return ResponseEntity.ok(filtered);
        } catch (Exception e) {
            logger.error("Error getting active periods for student", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * Get available schedule units for a period
     * Only shows units for subjects the student is enrolled in
     */
    @GetMapping("/period/{periodId}/units")
    public ResponseEntity<?> getAvailableUnits(@PathVariable UUID periodId, Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
            if (periodId == null) return ResponseEntity.badRequest().body(Map.of("error","periodId is required"));

            String emailOrUsername = auth.getName();
            Optional<User> userOpt = userRepository.findByEmail(emailOrUsername);
            if (userOpt.isEmpty()) {
                userOpt = userRepository.findByUsername(emailOrUsername);
            }
            User user = userOpt.orElseThrow(() -> new RuntimeException("User not found: " + emailOrUsername));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student not found"));

                // Load the period and use it to limit which subjects are considered
                Period period = periodRepository.findById(periodId)
                    .orElseThrow(() -> new RuntimeException("Period not found"));

            // Require student to have a confirmed YearEnrollment matching this period (use most recent confirmed)
            List<com.example.entity.YearEnrollment> confirmedYears = yearEnrollmentRepository.findByStudent_StudentId(student.getStudentId()).stream()
                    .filter(ye -> ye != null && ye.getStatus() == com.example.entity.YearEnrollment.EnrollmentStatus.confirmed)
                    .sorted(Comparator.comparing(ye -> ye.getConfirmedAt() != null ? ye.getConfirmedAt() : LocalDateTime.MIN))
                    .collect(Collectors.toList());

            if (confirmedYears.isEmpty()) {
                return ResponseEntity.status(403).body(Map.of("error", "Student must complete year enrollment (zápis na štúdium) before accessing schedule units"));
            }

            com.example.entity.YearEnrollment chosen = confirmedYears.get(confirmedYears.size() - 1);
            // check period matches chosen
            if (!Objects.equals(period.getAcademicYear(), chosen.getAcademicYear())) {
                return ResponseEntity.status(403).body(Map.of("error", "Student's confirmed year enrollment academic year does not match this period"));
            }
            if (period.getSemester() != null && chosen.getTargetSemester() != null && !period.getSemester().name().equals(chosen.getTargetSemester().name())) {
                return ResponseEntity.status(403).body(Map.of("error", "Student's confirmed year enrollment semester does not match this period"));
            }
            // Determine the enrollment window (if any) for this period — use its yearOfStudy to further restrict subjects
            List<Enrollment> enrollmentsForPeriod = enrollmentRepository.findByPeriod_PeriodIdAndEnrollmentType(periodId, Enrollment.EnrollmentType.schedule_unit);
            Integer periodYearOfStudy = null;
            if (enrollmentsForPeriod != null && !enrollmentsForPeriod.isEmpty()) {
                Enrollment chosenEnrollForPeriod = enrollmentsForPeriod.stream().filter(Enrollment::isActive).findFirst().orElse(enrollmentsForPeriod.get(0));
                periodYearOfStudy = chosenEnrollForPeriod.getYearOfStudy();
                // If enrollment window is scoped to a year, ensure student matches
                if (periodYearOfStudy != null && !Objects.equals(periodYearOfStudy, chosen.getTargetYearOfStudy())) {
                    return ResponseEntity.status(403).body(Map.of("error", "Student's confirmed year enrollment target year does not match this period's enrollment scope"));
                }
            }


                // Get subjects the student is actually enrolled in (SubjectStudent table)
                List<SubjectStudent> subjectStudentsAll = subjectStudentRepository.findById_StudentId(student.getStudentId());

                // Debug: show total subject-student rows
                logger.debug("totalSubjectStudentRows={}", (subjectStudentsAll != null ? subjectStudentsAll.size() : 0));
                Map<UUID, Boolean> subjectApprovedMap = new HashMap<>();
                if (subjectStudentsAll != null) {
                    for (SubjectStudent ss : subjectStudentsAll) {
                        Subject s = ss.getSubject();
                        logger.debug("subjectStudent -> subjectId={} subjYear={} subjSemester={}",
                                (s!=null?s.getSubjectId():"null"), (s!=null?s.getYear():"null"), (s!=null?s.getSemester():"null"));
                        if (s != null) {
                            boolean approved = ss.getApprovedAt() != null || ss.getApprovedBy() != null;
                            subjectApprovedMap.put(s.getSubjectId(), approved);
                        }
                    }
                }

                // Now filter subjects by properties (semester/year) to match current period
                // AND only include those that have been admin-approved (subjectApprovedMap==true)
                List<Subject> approvedSubjects = new ArrayList<>();
                if (subjectStudentsAll != null) {
                    final Period finalPeriod = period;
                    final Integer finalPeriodYear = periodYearOfStudy;
                    approvedSubjects = subjectStudentsAll.stream()
                        .map(SubjectStudent::getSubject)
                        .filter(Objects::nonNull)
                        .filter(subj -> {
                            // require admin approval
                            boolean isApproved = subjectApprovedMap.getOrDefault(subj.getSubjectId(), false);
                            if (!isApproved) return false;
                            boolean semMatches = finalPeriod.getSemester() == null || finalPeriod.getSemester().toString().equals(subj.getSemester());
                            boolean yearMatches = finalPeriodYear == null || Objects.equals(finalPeriodYear, subj.getYear());
                            return semMatches && yearMatches;
                        })
                        .collect(Collectors.toList());

                    // If no approved subjects matched, return empty list (do not show unapproved subjects)
                    if (approvedSubjects.isEmpty()) {
                        logger.warn("No admin-approved enrolled subjects matched period filters — not showing any schedule units.");
                    }
                }

            // Debug logging: print which subjects were selected
            logger.debug("getAvailableUnits periodId={} student={} approvedSubjectsCount={}", periodId, student.getStudentId(), approvedSubjects.size());
            for (Subject s : approvedSubjects) {
                logger.debug("Selected subject -> subjectId={} subjectName={}", (s != null ? s.getSubjectId() : "null"), (s != null ? s.getName() : "null"));
            }

            if (approvedSubjects.isEmpty()) {
                return ResponseEntity.ok(Collections.emptyList());
            }

                // Get student's current enrollments for the selected period
                List<ScheduleEnrollment> myEnrollments = scheduleEnrollmentRepository.findByStudentAndPeriod(student.getStudentId(), periodId);
                Set<UUID> enrolledUnitIds = myEnrollments.stream()
                    .filter(Objects::nonNull)
                    .filter(e -> "enrolled".equals(e.getStatus()) && e.getScheduleUnit() != null)
                    .map(e -> e.getScheduleUnit().getScheduleUnitId())
                    .filter(Objects::nonNull)
                    .collect(Collectors.toSet());
                // Also compute which specific unit enrollments have been admin-approved (approvedAt/approvedBy != null)
                Set<UUID> approvedUnitIds = myEnrollments.stream()
                    .filter(Objects::nonNull)
                    .filter(e -> e.getApprovedAt() != null || e.getApprovedBy() != null)
                    .filter(e -> e.getScheduleUnit() != null && e.getScheduleUnit().getScheduleUnitId() != null)
                    .map(e -> e.getScheduleUnit().getScheduleUnitId())
                    .collect(Collectors.toSet());

            List<Map<String, Object>> result = new ArrayList<>();
            // Deduplicate schedule units across subjects
            Set<UUID> seenUnitIds = new HashSet<>();
            for (Subject subject : approvedSubjects) {
                List<ScheduleUnit> units = scheduleUnitRepository.findBySubject_SubjectId(subject.getSubjectId());

                logger.debug("subjectId={} foundUnits={}", subject.getSubjectId(), (units != null ? units.size() : 0));

                if (units == null || units.isEmpty()) continue;

                for (ScheduleUnit unit : units) {
                    if (seenUnitIds.contains(unit.getScheduleUnitId())) continue;
                    seenUnitIds.add(unit.getScheduleUnitId());

                    Map<String, Object> unitData = new HashMap<>();
                    unitData.put("scheduleUnitId", unit.getScheduleUnitId());
                    unitData.put("subjectId", subject.getSubjectId());
                    unitData.put("subjectName", subject.getName());
                    unitData.put("subjectCode", subject.getCode());
                    unitData.put("type", unit.getType());
                    unitData.put("dayOfWeek", unit.getDayOfWeek());
                    unitData.put("startTime", unit.getStartTime());
                    unitData.put("endTime", unit.getEndTime());
                    unitData.put("teacherName", unit.getTeacher() != null ? unit.getTeacher().getName() : "N/A");
                    unitData.put("roomName", unit.getRoom() != null ? unit.getRoom().getName() : "N/A");
                    unitData.put("isEnrolled", enrolledUnitIds.contains(unit.getScheduleUnitId()));
                    unitData.put("subjectApproved", subjectApprovedMap.getOrDefault(subject.getSubjectId(), false));
                    unitData.put("unitApproved", approvedUnitIds.contains(unit.getScheduleUnitId()));
                    result.add(unitData);
                }
            }

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("Error while getting available units", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * Enroll in a schedule unit
     */
    @PostMapping("/enroll")
    public ResponseEntity<?> enroll(@RequestBody Map<String, String> payload, Authentication auth) {
        try {
            if (auth == null || auth.getName() == null) return ResponseEntity.status(401).body(Map.of("error","Unauthorized"));
            if (payload == null) return ResponseEntity.badRequest().body(Map.of("error","payload is required"));

            String emailOrUsername = auth.getName();
            Optional<User> userOpt = userRepository.findByEmail(emailOrUsername);
            if (userOpt.isEmpty()) {
                userOpt = userRepository.findByUsername(emailOrUsername);
            }
            User user = userOpt.orElseThrow(() -> new RuntimeException("User not found: " + emailOrUsername));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student not found"));

            UUID scheduleUnitId;
            UUID periodId;
            try {
                if (!payload.containsKey("scheduleUnitId") || payload.get("scheduleUnitId") == null) {
                    logger.debug("enroll: missing scheduleUnitId payload for user={}", emailOrUsername);
                    return ResponseEntity.badRequest().body(Map.of("error","scheduleUnitId is required"));
                }
                scheduleUnitId = UUID.fromString(payload.get("scheduleUnitId"));
                if (!payload.containsKey("periodId") || payload.get("periodId") == null) {
                    logger.debug("enroll: missing periodId payload for user={}", emailOrUsername);
                    return ResponseEntity.badRequest().body(Map.of("error","periodId is required"));
                }
                periodId = UUID.fromString(payload.get("periodId"));
            } catch (IllegalArgumentException ex) {
                logger.debug("enroll: invalid UUID in payload for user={} payload={} ex={}", emailOrUsername, payload, ex.getMessage());
                return ResponseEntity.badRequest().body(Map.of("error","Invalid UUID in payload"));
            }

                Objects.requireNonNull(scheduleUnitId, "scheduleUnitId is null");
                ScheduleUnit scheduleUnit = scheduleUnitRepository.findById(scheduleUnitId)
                    .orElseThrow(() -> new RuntimeException("Schedule unit not found"));
                Objects.requireNonNull(periodId, "periodId is null");
                Period period = periodRepository.findById(periodId)
                    .orElseThrow(() -> new RuntimeException("Period not found"));

                // Require student to have a confirmed YearEnrollment matching this period
                List<com.example.entity.YearEnrollment> confirmedYears = yearEnrollmentRepository.findByStudent_StudentId(student.getStudentId()).stream()
                        .filter(ye -> ye != null && ye.getStatus() == com.example.entity.YearEnrollment.EnrollmentStatus.confirmed)
                        .sorted(Comparator.comparing(ye -> ye.getConfirmedAt() != null ? ye.getConfirmedAt() : LocalDateTime.MIN))
                        .collect(Collectors.toList());

                if (confirmedYears.isEmpty()) {
                    return ResponseEntity.status(403).body(Map.of("error", "Student must complete year enrollment (zápis na štúdium) before enrolling in schedule units"));
                }

                com.example.entity.YearEnrollment chosen = confirmedYears.get(confirmedYears.size() - 1);
                if (!Objects.equals(period.getAcademicYear(), chosen.getAcademicYear())) {
                    return ResponseEntity.status(403).body(Map.of("error", "Student's confirmed year enrollment academic year does not match the schedule period"));
                }
                if (period.getSemester() != null && chosen.getTargetSemester() != null && !period.getSemester().name().equals(chosen.getTargetSemester().name())) {
                    return ResponseEntity.status(403).body(Map.of("error", "Student's confirmed year enrollment semester does not match the schedule period"));
                }
                // Check enrollment window for this period to validate yearOfStudy if the enrollment is scoped
                List<Enrollment> enrollmentsForPeriodAtEnroll = enrollmentRepository.findByPeriod_PeriodIdAndEnrollmentType(periodId, Enrollment.EnrollmentType.schedule_unit);
                Integer enrollWindowYear = null;
                if (enrollmentsForPeriodAtEnroll != null && !enrollmentsForPeriodAtEnroll.isEmpty()) {
                    Enrollment chosenEnroll = enrollmentsForPeriodAtEnroll.stream().filter(Enrollment::isActive).findFirst().orElse(enrollmentsForPeriodAtEnroll.get(0));
                    enrollWindowYear = chosenEnroll.getYearOfStudy();
                }
                if (enrollWindowYear != null && !Objects.equals(enrollWindowYear, chosen.getTargetYearOfStudy())) {
                    return ResponseEntity.status(403).body(Map.of("error", "Student's confirmed year enrollment target year does not match this period's enrollment scope"));
                }

            // Check subject presence
            if (scheduleUnit.getSubject() == null) {
                logger.debug("enroll: scheduleUnit has no subject. scheduleUnitId={} studentId={}", scheduleUnitId, student.getStudentId());
                return ResponseEntity.badRequest().body(Map.of("error","Schedule unit has no subject"));
            }
            // Check if student is enrolled in the subject (SubjectStudent table) for this period
            SubjectStudentId ssId = new SubjectStudentId(scheduleUnit.getSubject().getSubjectId(), student.getStudentId(), period.getPeriodId());
            Optional<SubjectStudent> subjectEnrollment = subjectStudentRepository.findById(ssId);

            if (subjectEnrollment.isEmpty()) {
                // Fallback: check if student is enrolled in the subject in any period
                UUID subjId = scheduleUnit.getSubject().getSubjectId();
                List<SubjectStudent> studentEnrolls = subjectStudentRepository.findById_StudentId(student.getStudentId());
                boolean enrolledInSubjectAnyPeriod = studentEnrolls.stream()
                        .anyMatch(ss -> ss.getSubject() != null && subjId.equals(ss.getSubject().getSubjectId()));

                if (!enrolledInSubjectAnyPeriod) {
                    logger.debug("enroll: student not enrolled in subject. studentId={} subjectId={} scheduleUnitId={} periodId={}", student.getStudentId(), subjId, scheduleUnitId, periodId);
                    return ResponseEntity.badRequest().body(Map.of("error", "Musíte byť zapísaný v predmete"));
                }
                // otherwise allow enrollment (student is enrolled in subject but possibly different period)
                logger.warn("student enrolled in subject in different period — allowing schedule enrollment as fallback");
            }

            // Check if an enrollment record already exists for this student+unit
            Optional<ScheduleEnrollment> existing = scheduleEnrollmentRepository
                    .findByStudentStudentIdAndScheduleUnitScheduleUnitId(student.getStudentId(), scheduleUnitId);

            if (existing.isPresent()) {
                ScheduleEnrollment ex = existing.get();
                if ("enrolled".equals(ex.getStatus())) {
                    logger.debug("enroll: already enrolled (id={}). Returning success. studentId={} scheduleUnitId={}", ex.getEnrollmentId(), student.getStudentId(), scheduleUnitId);
                    return ResponseEntity.ok(Map.of("message", "Už ste zapísaný v tejto rozvrhovej jednotke", "enrollmentId", ex.getEnrollmentId()));
                }

                // If there's an existing record but not currently enrolled (e.g., cancelled), reactivate it instead
                logger.info("enroll: re-activating existing enrollment record (id={}) for student={} unit={}", ex.getEnrollmentId(), student.getStudentId(), scheduleUnitId);
                ex.setStatus("enrolled");
                ex.setEnrolledAt(LocalDateTime.now());
                scheduleEnrollmentRepository.save(ex);
                return ResponseEntity.ok(Map.of("message", "Úspešne zapísané", "enrollmentId", ex.getEnrollmentId()));
            }

            // Create a new enrollment record
            ScheduleEnrollment enrollment = new ScheduleEnrollment();
            enrollment.setStudent(student);
            enrollment.setScheduleUnit(scheduleUnit);
            enrollment.setPeriod(period);
            enrollment.setEnrolledAt(LocalDateTime.now());
            enrollment.setStatus("enrolled");

            try {
                scheduleEnrollmentRepository.save(enrollment);
                return ResponseEntity.ok(Map.of("message", "Úspešne zapísané", "enrollmentId", enrollment.getEnrollmentId()));
            } catch (org.springframework.dao.DataIntegrityViolationException dive) {
                // Likely a unique constraint race (same student+scheduleUnit inserted concurrently).
                logger.warn("Duplicate detected when saving enrollment; attempting to recover by loading existing enrollment", dive);
                Optional<ScheduleEnrollment> existingAfter = scheduleEnrollmentRepository
                        .findByStudentStudentIdAndScheduleUnitScheduleUnitId(student.getStudentId(), scheduleUnitId);
                if (existingAfter.isPresent()) {
                    ScheduleEnrollment ex = existingAfter.get();
                    if ("enrolled".equals(ex.getStatus())) {
                        return ResponseEntity.ok(Map.of("message", "Už ste zapísaný v tejto rozvrhovej jednotke", "enrollmentId", ex.getEnrollmentId()));
                    }
                    // If the found record isn't enrolled, try to reactivate it
                    ex.setStatus("enrolled");
                    ex.setEnrolledAt(LocalDateTime.now());
                    scheduleEnrollmentRepository.save(ex);
                    return ResponseEntity.ok(Map.of("message", "Úspešne zapísané", "enrollmentId", ex.getEnrollmentId()));
                }
                // If we can't find it, rethrow to be handled by outer catch
                throw dive;
            }
        } catch (Exception e) {
            logger.error("Error enrolling in schedule unit", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * Unenroll from a schedule unit
     */
    @DeleteMapping("/unenroll/{scheduleUnitId}")
    public ResponseEntity<?> unenroll(@PathVariable UUID scheduleUnitId, Authentication auth) {
        try {
            String emailOrUsername = auth.getName();
            Optional<User> userOpt = userRepository.findByEmail(emailOrUsername);
            if (userOpt.isEmpty()) {
                userOpt = userRepository.findByUsername(emailOrUsername);
            }
            User user = userOpt.orElseThrow(() -> new RuntimeException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student not found"));

            ScheduleEnrollment enrollment = scheduleEnrollmentRepository
                    .findByStudentStudentIdAndScheduleUnitScheduleUnitId(student.getStudentId(), scheduleUnitId)
                    .orElseThrow(() -> new RuntimeException("Enrollment not found"));

            // Verify ownership
            if (!enrollment.getStudent().getStudentId().equals(student.getStudentId())) {
                return ResponseEntity.status(403).body(Map.of("error", "Nemáte oprávnenie"));
            }

            enrollment.setStatus("cancelled");
            scheduleEnrollmentRepository.save(enrollment);

            return ResponseEntity.ok(Map.of("message", "Úspešne odhlásené"));
        } catch (Exception e) {
            logger.error("Error unenrolling from schedule unit", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }

    /**
     * Get my schedule enrollments
     */
    @GetMapping("/my-enrollments")
    public ResponseEntity<?> getMyEnrollments(Authentication auth) {
        try {
            String emailOrUsername = auth.getName();
            Optional<User> userOpt = userRepository.findByEmail(emailOrUsername);
            if (userOpt.isEmpty()) {
                userOpt = userRepository.findByUsername(emailOrUsername);
            }
            User user = userOpt.orElseThrow(() -> new RuntimeException("User not found"));

            Student student = studentRepository.findByUser_UserId(user.getUserId())
                    .orElseThrow(() -> new RuntimeException("Student not found"));

            List<ScheduleEnrollment> enrollments = scheduleEnrollmentRepository
                    .findByStudentStudentIdAndStatus(student.getStudentId(), "enrolled");

            List<Map<String, Object>> result = enrollments.stream().map(enrollment -> {
                ScheduleUnit unit = enrollment.getScheduleUnit();
                Subject subject = unit.getSubject();

                Map<String, Object> data = new HashMap<>();
                data.put("enrollmentId", enrollment.getEnrollmentId());
                data.put("scheduleUnitId", unit != null ? unit.getScheduleUnitId() : null);
                data.put("subjectName", subject != null ? subject.getName() : "N/A");
                data.put("subjectCode", subject != null ? subject.getCode() : "N/A");
                data.put("type", unit.getType());
                data.put("dayOfWeek", unit.getDayOfWeek());
                data.put("startTime", unit.getStartTime());
                data.put("endTime", unit.getEndTime());
                data.put("teacherName", unit.getTeacher() != null ? unit.getTeacher().getName() : "N/A");
                data.put("roomName", unit.getRoom() != null ? unit.getRoom().getName() : "N/A");
                data.put("enrolledAt", enrollment.getEnrolledAt());
                return data;
            }).collect(Collectors.toList());

            return ResponseEntity.ok(result);
        } catch (Exception e) {
            logger.error("Error fetching my enrollments", e);
            return ResponseEntity.status(500).body(Map.of("error", e.getMessage()));
        }
    }
}
