package com.example.controller;

import com.example.entity.*;
import com.example.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.*;
import java.util.Objects;

@RestController
@RequestMapping("/admin/schedule-unit-groups")
public class ScheduleUnitGroupController {

    private final ScheduleUnitRepository scheduleUnitRepository;
    private final ScheduleUnitStudentGroupRepository scheduleUnitGroupRepository;
    private final StudentGroupRepository studentGroupRepository;
    private final StudentGroupMembershipRepository membershipRepository;
    private final SubjectStudentRepository subjectStudentRepository;

    public ScheduleUnitGroupController(
            ScheduleUnitRepository scheduleUnitRepository,
            ScheduleUnitStudentGroupRepository scheduleUnitGroupRepository,
            StudentGroupRepository studentGroupRepository,
            StudentGroupMembershipRepository membershipRepository,
            SubjectStudentRepository subjectStudentRepository
    ) {
        this.scheduleUnitRepository = scheduleUnitRepository;
        this.scheduleUnitGroupRepository = scheduleUnitGroupRepository;
        this.studentGroupRepository = studentGroupRepository;
        this.membershipRepository = membershipRepository;
        this.subjectStudentRepository = subjectStudentRepository;
    }

    private static final Logger logger = LoggerFactory.getLogger(ScheduleUnitGroupController.class);

    // ======================================
    // 🔹 GET assigned groups for a schedule unit
    // ======================================
    @GetMapping("/schedule-unit/{scheduleUnitId}")
    public ResponseEntity<?> getAssignedGroups(@PathVariable UUID scheduleUnitId) {
        try {
            if (scheduleUnitId == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "scheduleUnitId is required"));
            }
            Objects.requireNonNull(scheduleUnitId);
            logger.debug("Fetching assigned groups for scheduleUnit {}", scheduleUnitId);
            List<ScheduleUnitStudentGroup> assignments = scheduleUnitGroupRepository.findById_ScheduleUnitId(scheduleUnitId);
            
            List<Map<String, Object>> result = new ArrayList<>();
            for (ScheduleUnitStudentGroup assignment : assignments) {
                StudentGroup group = assignment.getGroup();
                if (group == null) continue;
                Long studentCount = membershipRepository.countStudentsInGroup(group.getGroupId());

                Map<String, Object> groupData = new HashMap<>();
                groupData.put("groupId", group.getGroupId());
                groupData.put("name", group.getName());
                groupData.put("yearOfStudy", group.getYearOfStudy());
                groupData.put("studentCount", studentCount);
                groupData.put("maxCapacity", group.getMaxCapacity());
                if (group.getProgram() != null) {
                    groupData.put("programId", group.getProgram().getProgramId());
                    groupData.put("programName", group.getProgram().getName());
                } else {
                    groupData.put("programId", null);
                    groupData.put("programName", null);
                }

                result.add(groupData);
            }
            
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to fetch assigned groups",
                    "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 GET available groups for a schedule unit
    // Filters groups where ALL students are enrolled in the schedule unit's subject
    // ======================================
    @GetMapping("/schedule-unit/{scheduleUnitId}/available")
    public ResponseEntity<?> getAvailableGroups(@PathVariable UUID scheduleUnitId) {
        try {
            if (scheduleUnitId == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "scheduleUnitId is required"));
            }
            Objects.requireNonNull(scheduleUnitId);
            logger.debug("Fetching available groups for scheduleUnit {}", scheduleUnitId);

            // Get schedule unit
            ScheduleUnit scheduleUnit = scheduleUnitRepository.findById(scheduleUnitId)
                    .orElseThrow(() -> new IllegalArgumentException("Schedule unit not found"));

            Subject subject = scheduleUnit.getSubject();
            if (subject == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "Schedule unit has no subject"));
            }
            UUID subjectId = subject.getSubjectId();
            UUID programId = subject.getProgram() != null ? subject.getProgram().getProgramId() : null;
            int year = subject.getYear();
            String semester = subject.getSemester();
            
            // Get all groups for this program/year/semester
            List<StudentGroup> allGroups = studentGroupRepository.findByProgramProgramIdAndYearOfStudy(programId, year);
            
            // Get already assigned groups
            List<ScheduleUnitStudentGroup> assignments = scheduleUnitGroupRepository.findById_ScheduleUnitId(scheduleUnitId);
            Set<UUID> assignedGroupIds = new HashSet<>();
            for (ScheduleUnitStudentGroup assignment : assignments) {
                assignedGroupIds.add(assignment.getGroup().getGroupId());
            }
            
            // Filter groups where ALL students are enrolled in this subject
            List<Map<String, Object>> availableGroups = new ArrayList<>();
            for (StudentGroup group : allGroups) {
                if (assignedGroupIds.contains(group.getGroupId())) {
                    continue; // Already assigned
                }
                
                // Get all students in this group
                List<StudentGroupMembership> memberships = membershipRepository.findById_GroupId(group.getGroupId());
                if (memberships.isEmpty()) {
                    continue; // Empty group
                }
                
                // Check if ALL students in group are enrolled in this subject AND have matching semester
                boolean allEnrolled = true;
                    for (StudentGroupMembership membership : memberships) {
                    Student student = membership.getStudent();
                    if (student == null) { allEnrolled = false; break; }
                    
                    // Check semester match
                    if (student.getCurrentSemester() == null || semester == null || !student.getCurrentSemester().equals(semester)) {
                        allEnrolled = false;
                        break;
                    }
                    
                    // Check if student is enrolled in this subject
                    List<SubjectStudent> enrollments = subjectStudentRepository.findById_StudentId(student.getStudentId());
                    boolean enrolledInSubject = enrollments.stream()
                            .filter(Objects::nonNull)
                            .anyMatch(ss -> ss.getSubject() != null && Objects.equals(ss.getSubject().getSubjectId(), subjectId));
                    
                    if (!enrolledInSubject) {
                        allEnrolled = false;
                        break;
                    }
                }
                
                if (allEnrolled) {
                    Long studentCount = membershipRepository.countStudentsInGroup(group.getGroupId());
                    
                    Map<String, Object> groupData = new HashMap<>();
                    groupData.put("groupId", group.getGroupId());
                    groupData.put("name", group.getName());
                    groupData.put("yearOfStudy", group.getYearOfStudy());
                    groupData.put("studentCount", studentCount);
                    groupData.put("maxCapacity", group.getMaxCapacity());
                    
                    availableGroups.add(groupData);
                }
            }
            
            return ResponseEntity.ok(availableGroups);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to fetch available groups",
                    "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 ASSIGN groups to schedule unit with conflict validation
    // ======================================
    @PostMapping("/schedule-unit/{scheduleUnitId}/assign")
    @Transactional
    public ResponseEntity<?> assignGroups(@PathVariable UUID scheduleUnitId, @RequestBody List<String> groupIds) {
        try {
            if (scheduleUnitId == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "scheduleUnitId is required"));
            }
            Objects.requireNonNull(scheduleUnitId);
            ScheduleUnit scheduleUnit = scheduleUnitRepository.findById(scheduleUnitId)
                    .orElseThrow(() -> new IllegalArgumentException("Schedule unit not found"));

            UUID programId = scheduleUnit.getSubject() != null && scheduleUnit.getSubject().getProgram() != null
                    ? scheduleUnit.getSubject().getProgram().getProgramId() : null;

            if (groupIds == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "groupIds is required"));
            }

            for (String groupIdStr : groupIds) {
                if (groupIdStr == null) continue;
                UUID groupId;
                try {
                    groupId = UUID.fromString(groupIdStr);
                } catch (IllegalArgumentException ex) {
                    return ResponseEntity.badRequest().body(Map.of("error", "Invalid groupId: " + groupIdStr));
                }
                Objects.requireNonNull(groupId);
                StudentGroup group = studentGroupRepository.findById(groupId)
                        .orElseThrow(() -> new IllegalArgumentException("Group not found: " + groupId));
                
                // Validate: group must be from same program as subject
                if (programId == null || group.getProgram() == null || !Objects.equals(group.getProgram().getProgramId(), programId)) {
                    return ResponseEntity.badRequest().body(Map.of(
                            "error", "Skupina '" + group.getName() + "' nie je z rovnakého programu ako predmet"
                    ));
                }
                
                // VALIDATION: Check for time conflicts with this group's other schedule units
                String conflict = checkGroupScheduleConflict(group.getGroupId(), scheduleUnit);
                if (conflict != null) {
                    return ResponseEntity.badRequest().body(Map.of(
                            "error", "Konflikt rozvrhu",
                            "details", conflict
                    ));
                }
                
                // Check if already assigned
                List<ScheduleUnitStudentGroup> existing = scheduleUnitGroupRepository.findById_ScheduleUnitId(scheduleUnitId);
                boolean alreadyAssigned = existing.stream()
                        .anyMatch(a -> a.getGroup().getGroupId().equals(groupId));
                
                if (!alreadyAssigned) {
                    ScheduleUnitStudentGroup assignment = new ScheduleUnitStudentGroup(scheduleUnit, group);
                    scheduleUnitGroupRepository.save(assignment);
                }
            }
            
            return ResponseEntity.ok(Map.of(
                    "message", "Groups assigned successfully",
                    "count", groupIds.size()
            ));
        } catch (Exception e) {
            logger.error("Failed to assign groups for scheduleUnit {}", scheduleUnitId, e);
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to assign groups",
                    "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 UNASSIGN a group from schedule unit
    // ======================================
    @DeleteMapping("/schedule-unit/{scheduleUnitId}/group/{groupId}")
    @Transactional
    public ResponseEntity<?> unassignGroup(@PathVariable UUID scheduleUnitId, @PathVariable UUID groupId) {
        try {
            if (scheduleUnitId == null || groupId == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "scheduleUnitId and groupId are required"));
            }
            Objects.requireNonNull(scheduleUnitId);
            Objects.requireNonNull(groupId);
            logger.debug("Unassign group {} from scheduleUnit {}", groupId, scheduleUnitId);
            List<ScheduleUnitStudentGroup> assignments = scheduleUnitGroupRepository.findById_ScheduleUnitId(scheduleUnitId);
            
            for (ScheduleUnitStudentGroup assignment : assignments) {
                if (assignment.getGroup().getGroupId().equals(groupId)) {
                    scheduleUnitGroupRepository.delete(assignment);
                    return ResponseEntity.ok(Map.of("message", "Group unassigned successfully"));
                }
            }
            
            return ResponseEntity.notFound().build();
        } catch (Exception e) {
            logger.error("Failed to unassign group {} from scheduleUnit {}", groupId, scheduleUnitId, e);
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to unassign group",
                    "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 VALIDATION: Check if group has schedule conflict
    // ======================================
    private String checkGroupScheduleConflict(UUID groupId, ScheduleUnit newUnit) {
        // Get all schedule units where this group is already assigned
        List<ScheduleUnitStudentGroup> groupAssignments = scheduleUnitGroupRepository.findById_GroupId(groupId);
        
        for (ScheduleUnitStudentGroup assignment : groupAssignments) {
            ScheduleUnit existingUnit = assignment.getScheduleUnit();
            if (existingUnit == null || newUnit == null) continue;
            // Check if same day and time overlap
            if (existingUnit.getDayOfWeek() == null || newUnit.getDayOfWeek() == null) continue;
            if (existingUnit.getDayOfWeek().equals(newUnit.getDayOfWeek()) && 
                timesOverlap(existingUnit.getStartTime(), existingUnit.getEndTime(), 
                            newUnit.getStartTime(), newUnit.getEndTime())) {
                
                String subjectName = existingUnit.getSubject() != null ? existingUnit.getSubject().getName() : "Unknown";
                return "Skupina má už rozvrh v tomto čase (" + existingUnit.getDayOfWeek() + 
                       " " + existingUnit.getStartTime() + " - " + existingUnit.getEndTime() + ") " +
                       "pre predmet '" + subjectName + "'. " +
                       "Študenti nemôžu mať dva predmety v rovnakom čase.";
            }
        }
        
        return null; // No conflict
    }

    // ======================================
    // 🔹 Helper: Check if two time ranges overlap
    // ======================================
    private boolean timesOverlap(java.sql.Timestamp start1, java.sql.Timestamp end1, 
                                 java.sql.Timestamp start2, java.sql.Timestamp end2) {
        return start1.before(end2) && end1.after(start2);
    }
}
