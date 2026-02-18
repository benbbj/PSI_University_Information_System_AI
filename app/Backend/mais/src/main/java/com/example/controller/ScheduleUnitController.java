package com.example.controller;

import com.example.entity.ScheduleUnit;
import com.example.entity.Period;
import com.example.entity.Subject;
import com.example.entity.Room;
import com.example.entity.Teacher;
import com.example.repository.ScheduleUnitRepository;
import com.example.repository.PeriodRepository;
import com.example.repository.SubjectRepository;
import com.example.repository.RoomRepository;
import com.example.repository.TeacherRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.sql.Timestamp;
import java.util.*;
import java.util.Objects;

@RestController
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RequestMapping("/admin/schedule-units")
public class ScheduleUnitController {

    private final ScheduleUnitRepository scheduleUnitRepository;
    private final SubjectRepository subjectRepository;
    private final RoomRepository roomRepository;
    private final TeacherRepository teacherRepository;
    private final PeriodRepository periodRepository;

    public ScheduleUnitController(
            ScheduleUnitRepository scheduleUnitRepository,
            SubjectRepository subjectRepository,
            RoomRepository roomRepository,
            TeacherRepository teacherRepository,
            PeriodRepository periodRepository
    ) {
        this.scheduleUnitRepository = scheduleUnitRepository;
        this.subjectRepository = subjectRepository;
        this.roomRepository = roomRepository;
        this.teacherRepository = teacherRepository;
        this.periodRepository = periodRepository;
    }

    private static final Logger logger = LoggerFactory.getLogger(ScheduleUnitController.class);

    // ======================================
    // 🔹 GET all schedule units
    // ======================================
    @GetMapping
    public List<ScheduleUnit> getAllScheduleUnits() {
        return scheduleUnitRepository.findAll();
    }

    // ======================================
    // 🔹 GET schedule unit by ID
    // ======================================
    @GetMapping("/{scheduleUnitId}")
    public ResponseEntity<ScheduleUnit> getScheduleUnitById(@PathVariable UUID scheduleUnitId) {
        if (scheduleUnitId == null) {
            return ResponseEntity.badRequest().body(null);
        }
        Objects.requireNonNull(scheduleUnitId);
        logger.debug("Fetching schedule unit {}", scheduleUnitId);
        return scheduleUnitRepository.findById(scheduleUnitId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 GET schedule units by subject ID
    // ======================================
    @GetMapping("/subject/{subjectId}")
    public List<ScheduleUnit> getScheduleUnitsBySubject(@PathVariable UUID subjectId) {
        if (subjectId == null) return Collections.emptyList();
        Objects.requireNonNull(subjectId);
        logger.debug("Fetching schedule units for subject {}", subjectId);
        return scheduleUnitRepository.findBySubject_SubjectId(subjectId);
    }

    // ======================================
    // 🔹 GET schedule units by teacher ID
    // ======================================
    @GetMapping("/teacher/{teacherId}")
    public List<ScheduleUnit> getScheduleUnitsByTeacher(@PathVariable UUID teacherId,
                                                       @RequestParam(required = false) UUID periodId) {
        if (teacherId == null) return Collections.emptyList();
        Objects.requireNonNull(teacherId);
        logger.debug("Fetching schedule units for teacher {} (periodId={})", teacherId, periodId);

        if (periodId != null) {
            return scheduleUnitRepository.findByTeacher_TeacherIdAndPeriod_PeriodId(teacherId, periodId);
        }

        // Default to current in-progress Period
        List<Period> active = periodRepository.findByInProgressTrueOrderByCreatedAtDesc();
        if (active == null || active.isEmpty()) {
            return Collections.emptyList();
        }
        UUID activePeriodId = active.get(0).getPeriodId();
        return scheduleUnitRepository.findByTeacher_TeacherIdAndPeriod_PeriodId(teacherId, activePeriodId);
    }

    // ======================================
    // 🔹 GET schedule units by room ID
    // ======================================
    @GetMapping("/room/{roomId}")
    public List<ScheduleUnit> getScheduleUnitsByRoom(@PathVariable UUID roomId,
                                                    @RequestParam(required = false) UUID periodId) {
        if (roomId == null) return Collections.emptyList();
        Objects.requireNonNull(roomId);
        logger.debug("Fetching schedule units for room {} (periodId={})", roomId, periodId);

        if (periodId != null) {
            return scheduleUnitRepository.findByRoom_RoomIdAndPeriod_PeriodId(roomId, periodId);
        }

        // Default to current in-progress Period
        List<Period> active = periodRepository.findByInProgressTrueOrderByCreatedAtDesc();
        if (active == null || active.isEmpty()) {
            return Collections.emptyList();
        }
        UUID activePeriodId = active.get(0).getPeriodId();
        return scheduleUnitRepository.findByRoom_RoomIdAndPeriod_PeriodId(roomId, activePeriodId);
    }

    // ======================================
    // 🔹 GET schedule units by day of week
    // ======================================
    @GetMapping("/day/{dayOfWeek}")
    public List<ScheduleUnit> getScheduleUnitsByDay(@PathVariable String dayOfWeek) {
        return scheduleUnitRepository.findByDayOfWeek(dayOfWeek);
    }

    // ======================================
    // 🔹 CREATE schedule unit with conflict validation
    // ======================================
    @PostMapping
    public ResponseEntity<?> createScheduleUnit(@RequestBody Map<String, Object> payload) {
        try {
            Object subjObj = payload.get("subjectId");
            Object teachObj = payload.get("teacherId");
            if (subjObj == null || teachObj == null || payload.get("startTime") == null || payload.get("endTime") == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "subjectId, teacherId, startTime and endTime are required"));
            }
            UUID subjectId;
            UUID teacherId;
            try {
                subjectId = UUID.fromString((String) subjObj);
                teacherId = UUID.fromString((String) teachObj);
            } catch (IllegalArgumentException ex) {
                return ResponseEntity.badRequest().body(Map.of("error", "Invalid UUID for subjectId or teacherId"));
            }
            String roomIdStr = (String) payload.get("roomId");
            String startTimeStr = (String) payload.get("startTime");
            String endTimeStr = (String) payload.get("endTime");
            String dayOfWeek = (String) payload.get("dayOfWeek");
            String type = (String) payload.get("type");
            String notes = (String) payload.get("notes");

                Objects.requireNonNull(subjectId);
                Objects.requireNonNull(teacherId);
                Subject subject = subjectRepository.findById(subjectId)
                    .orElseThrow(() -> new IllegalArgumentException("Subject not found"));
                Teacher teacher = teacherRepository.findById(teacherId)
                    .orElseThrow(() -> new IllegalArgumentException("Teacher not found"));

            Timestamp startTime = Timestamp.valueOf(startTimeStr);
            Timestamp endTime = Timestamp.valueOf(endTimeStr);

            // VALIDATION 1: Check for lecture (P) conflicts - only ONE lecture per subject per program/year/semester at a time
            if (type != null && type.equalsIgnoreCase("P")) {
                String conflict = checkLectureConflict(subject, startTime, endTime, dayOfWeek, null);
                if (conflict != null) {
                    return ResponseEntity.badRequest().body(Map.of(
                            "error", "Konflikt prednášky",
                            "details", conflict
                    ));
                }
            }

            ScheduleUnit scheduleUnit = new ScheduleUnit();
            scheduleUnit.setSubject(subject);
            scheduleUnit.setTeacher(teacher);
            scheduleUnit.setStartTime(startTime);
            scheduleUnit.setEndTime(endTime);
            scheduleUnit.setDayOfWeek(dayOfWeek);
            scheduleUnit.setType(type);
            scheduleUnit.setNotes(notes);

            // Room is optional
            if (roomIdStr != null && !roomIdStr.isEmpty()) {
                UUID roomId;
                try {
                    roomId = UUID.fromString(roomIdStr);
                } catch (IllegalArgumentException ex) {
                    return ResponseEntity.badRequest().body(Map.of("error", "Invalid roomId"));
                }
                Objects.requireNonNull(roomId);
                Room room = roomRepository.findById(roomId)
                        .orElseThrow(() -> new IllegalArgumentException("Room not found"));
                scheduleUnit.setRoom(room);
            }

            // Assign Period: optional in payload, otherwise use current in-progress Period
            Object periodObj = payload.get("periodId");
            Period period = null;
            if (periodObj != null) {
                try {
                    UUID periodUuid = UUID.fromString((String) periodObj);
                    period = periodRepository.findById(periodUuid).orElse(null);
                    if (period == null) {
                        return ResponseEntity.badRequest().body(Map.of("error", "periodId not found"));
                    }
                } catch (IllegalArgumentException ex) {
                    return ResponseEntity.badRequest().body(Map.of("error", "Invalid periodId"));
                }
            } else {
                List<Period> active = periodRepository.findByInProgressTrueOrderByCreatedAtDesc();
                if (active == null || active.isEmpty()) {
                    return ResponseEntity.badRequest().body(Map.of("error", "No in-progress Period found"));
                }
                period = active.get(0);
            }
            scheduleUnit.setPeriod(period);

            Objects.requireNonNull(scheduleUnit);
            scheduleUnitRepository.save(scheduleUnit);
            return ResponseEntity.ok(scheduleUnit);
        } catch (Exception e) {
            logger.error("Failed to create schedule unit", e);
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to create schedule unit",
                    "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 VALIDATION: Check lecture conflicts
    // Lectures (P) for same program/year/semester cannot overlap
    // ======================================
    private String checkLectureConflict(Subject subject, Timestamp startTime, Timestamp endTime, String dayOfWeek, UUID excludeScheduleUnitId) {
        // Get all schedule units for the same program/year/semester
        List<Subject> siblingSubjects = subjectRepository.findByProgramProgramIdAndYearAndSemester(
                subject.getProgram().getProgramId(),
                subject.getYear(),
                subject.getSemester()
        );

        for (Subject siblingSubject : siblingSubjects) {
            List<ScheduleUnit> units = scheduleUnitRepository.findBySubject_SubjectId(siblingSubject.getSubjectId());
            
            for (ScheduleUnit unit : units) {
                // Skip if this is the same unit being updated
                if (excludeScheduleUnitId != null && unit.getScheduleUnitId().equals(excludeScheduleUnitId)) {
                    continue;
                }

                // Only check lectures (P)
                if (unit.getType() == null || !unit.getType().equalsIgnoreCase("P")) {
                    continue;
                }

                // Check if same day and time overlap
                if (unit.getDayOfWeek().equals(dayOfWeek) && timesOverlap(unit.getStartTime(), unit.getEndTime(), startTime, endTime)) {
                    return "Prednáška pre predmet '" + siblingSubject.getName() + "' už existuje v tomto čase " +
                           "(" + dayOfWeek + " " + unit.getStartTime() + " - " + unit.getEndTime() + "). " +
                           "Študenti " + subject.getYear() + ". ročníka programu " + subject.getProgram().getName() +
                           " nemôžu mať dve prednášky v rovnakom čase.";
                }
            }
        }
        
        return null; // No conflict
    }

    // ======================================
    // 🔹 Helper: Check if two time ranges overlap
    // ======================================
    private boolean timesOverlap(Timestamp start1, Timestamp end1, Timestamp start2, Timestamp end2) {
        return start1.before(end2) && end1.after(start2);
    }

    // ======================================
    // 🔹 UPDATE schedule unit
    // ======================================
    @PutMapping("/{scheduleUnitId}")
    public ResponseEntity<?> updateScheduleUnit(@PathVariable UUID scheduleUnitId, @RequestBody Map<String, Object> payload) {
        if (scheduleUnitId == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "scheduleUnitId is required"));
        }
        Objects.requireNonNull(scheduleUnitId);
        logger.debug("Updating schedule unit {}", scheduleUnitId);
        return scheduleUnitRepository.findById(scheduleUnitId).map(scheduleUnit -> {
            try {
                if (payload.containsKey("subjectId")) {
                    Object subjObj = payload.get("subjectId");
                    if (subjObj == null) return ResponseEntity.badRequest().body(Map.of("error", "subjectId cannot be null"));
                    UUID subjectId;
                    try { subjectId = UUID.fromString((String) subjObj); } catch (IllegalArgumentException ex) {
                        return ResponseEntity.badRequest().body(Map.of("error", "Invalid subjectId"));
                    }
                    Objects.requireNonNull(subjectId);
                    Subject subject = subjectRepository.findById(subjectId)
                            .orElseThrow(() -> new IllegalArgumentException("Subject not found"));
                    scheduleUnit.setSubject(subject);
                }

                if (payload.containsKey("teacherId")) {
                    Object tObj = payload.get("teacherId");
                    if (tObj == null) return ResponseEntity.badRequest().body(Map.of("error", "teacherId cannot be null"));
                    UUID teacherId;
                    try { teacherId = UUID.fromString((String) tObj); } catch (IllegalArgumentException ex) {
                        return ResponseEntity.badRequest().body(Map.of("error", "Invalid teacherId"));
                    }
                    Objects.requireNonNull(teacherId);
                    Teacher teacher = teacherRepository.findById(teacherId)
                            .orElseThrow(() -> new IllegalArgumentException("Teacher not found"));
                    scheduleUnit.setTeacher(teacher);
                }

                if (payload.containsKey("roomId")) {
                    String roomIdStr = (String) payload.get("roomId");
                    if (roomIdStr != null && !roomIdStr.isEmpty()) {
                        UUID roomId;
                        try { roomId = UUID.fromString(roomIdStr); } catch (IllegalArgumentException ex) {
                            return ResponseEntity.badRequest().body(Map.of("error", "Invalid roomId"));
                        }
                        Objects.requireNonNull(roomId);
                        Room room = roomRepository.findById(roomId)
                            .orElseThrow(() -> new IllegalArgumentException("Room not found"));
                        scheduleUnit.setRoom(room);
                    } else {
                        scheduleUnit.setRoom(null);
                    }
                }

                if (payload.containsKey("periodId")) {
                    String periodIdStr = (String) payload.get("periodId");
                    if (periodIdStr != null && !periodIdStr.isEmpty()) {
                        UUID periodId;
                        try { periodId = UUID.fromString(periodIdStr); } catch (IllegalArgumentException ex) {
                            return ResponseEntity.badRequest().body(Map.of("error", "Invalid periodId"));
                        }
                        Period p = periodRepository.findById(periodId).orElseThrow(() -> new IllegalArgumentException("Period not found"));
                        scheduleUnit.setPeriod(p);
                    } else {
                        scheduleUnit.setPeriod(null);
                    }
                }

                if (payload.containsKey("startTime"))
                    scheduleUnit.setStartTime(Timestamp.valueOf((String) payload.get("startTime")));
                if (payload.containsKey("endTime"))
                    scheduleUnit.setEndTime(Timestamp.valueOf((String) payload.get("endTime")));
                if (payload.containsKey("dayOfWeek"))
                    scheduleUnit.setDayOfWeek((String) payload.get("dayOfWeek"));
                if (payload.containsKey("type"))
                    scheduleUnit.setType((String) payload.get("type"));
                if (payload.containsKey("notes"))
                    scheduleUnit.setNotes((String) payload.get("notes"));

                Objects.requireNonNull(scheduleUnit);
                scheduleUnitRepository.save(scheduleUnit);
                return ResponseEntity.ok(scheduleUnit);
            } catch (Exception e) {
                logger.error("Failed to update schedule unit {}", scheduleUnitId, e);
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Failed to update schedule unit",
                        "details", e.getMessage()
                ));
            }
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 DELETE schedule unit
    // ======================================
    @DeleteMapping("/{scheduleUnitId}")
    public ResponseEntity<?> deleteScheduleUnit(@PathVariable UUID scheduleUnitId) {
        if (scheduleUnitId == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "scheduleUnitId is required"));
        }
        Objects.requireNonNull(scheduleUnitId);
        logger.debug("Deleting schedule unit {}", scheduleUnitId);
        return scheduleUnitRepository.findById(scheduleUnitId).map(scheduleUnit -> {
            Objects.requireNonNull(scheduleUnit);
            scheduleUnitRepository.delete(scheduleUnit);
            return ResponseEntity.ok(Map.of("message", "Schedule unit deleted successfully"));
        }).orElse(ResponseEntity.notFound().build());
    }
}
