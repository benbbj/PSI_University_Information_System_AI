package com.example.controller;

import com.example.entity.*;
import com.example.repository.*;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.bind.annotation.*;

import java.util.*;
import java.util.Objects;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/admin/student-groups")
public class StudentGroupController {

    private final StudentGroupRepository studentGroupRepository;
    private final StudentGroupMembershipRepository membershipRepository;
    private final StudentRepository studentRepository;
    private final ProgramRepository programRepository;
    private final SubjectStudentRepository subjectStudentRepository;

    public StudentGroupController(
            StudentGroupRepository studentGroupRepository,
            StudentGroupMembershipRepository membershipRepository,
            StudentRepository studentRepository,
            ProgramRepository programRepository,
            SubjectStudentRepository subjectStudentRepository
    ) {
        this.studentGroupRepository = studentGroupRepository;
        this.membershipRepository = membershipRepository;
        this.studentRepository = studentRepository;
        this.programRepository = programRepository;
        this.subjectStudentRepository = subjectStudentRepository;
    }

    private static final Logger logger = LoggerFactory.getLogger(StudentGroupController.class);

    // ======================================
    // 🔹 GET ALL GROUPS for a program
    // ======================================
    @GetMapping("/program/{programId}")
    public ResponseEntity<?> getGroupsByProgram(@PathVariable UUID programId) {
        try {
            if (programId == null) return ResponseEntity.badRequest().body(Map.of("error", "programId is required"));
            Objects.requireNonNull(programId);
            logger.debug("Fetching groups for program {}", programId);
            List<StudentGroup> groups = studentGroupRepository.findByProgramProgramId(programId);
            
            // Enrich with student count
            List<Map<String, Object>> result = new ArrayList<>();
            for (StudentGroup group : groups) {
                Map<String, Object> groupData = new HashMap<>();
                groupData.put("groupId", group.getGroupId());
                groupData.put("name", group.getName());
                groupData.put("yearOfStudy", group.getYearOfStudy());
                groupData.put("maxCapacity", group.getMaxCapacity());
                
                Long count = membershipRepository.countStudentsInGroup(group.getGroupId());
                groupData.put("currentCount", count);
                
                result.add(groupData);
            }
            
            return ResponseEntity.ok(result);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to fetch groups",
                    "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 CREATE GROUPS and AUTO-DISTRIBUTE students
    // Groups students by their enrolled subjects
    // ======================================
    @PostMapping("/auto-create")
    @Transactional
    public ResponseEntity<?> autoCreateGroups(@RequestBody Map<String, Object> payload) {
        try {
            if (payload == null) return ResponseEntity.badRequest().body(Map.of("error", "payload is required"));

            Object programIdObj = payload.get("programId");
            if (!(programIdObj instanceof String)) return ResponseEntity.badRequest().body(Map.of("error", "programId is required and must be a string UUID"));
            UUID programId;
            try {
                programId = UUID.fromString((String) programIdObj);
            } catch (IllegalArgumentException ex) {
                return ResponseEntity.badRequest().body(Map.of("error", "Invalid programId"));
            }

            Object yearObj = payload.get("yearOfStudy");
            Integer yearOfStudy = yearObj instanceof Number ? ((Number) yearObj).intValue() : null;
            if (yearOfStudy == null) return ResponseEntity.badRequest().body(Map.of("error", "yearOfStudy is required"));

            Object groupSizeObj = payload.get("groupSize");
            Integer groupSize = groupSizeObj instanceof Number ? ((Number) groupSizeObj).intValue() : 20;

            Objects.requireNonNull(programId);
            logger.info("Auto-creating groups for program={}, year={}, groupSize={}", programId, yearOfStudy, groupSize);

            // Find program
            Program program = programRepository.findById(programId)
                    .orElseThrow(() -> new IllegalArgumentException("Program not found"));

            // Find all students in this program and year
            List<Student> students = studentRepository.findByProgramProgramIdAndCurrentYearOfStudy(
                    programId, yearOfStudy
            );

            if (students.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "No students found for the specified criteria"
                ));
            }

            logger.debug("Found {} students to distribute", students.size());

            // Delete existing groups for this program and year
            List<StudentGroup> existingGroups = studentGroupRepository.findByProgramProgramIdAndYearOfStudy(programId, yearOfStudy);
            for (StudentGroup g : existingGroups) {
                membershipRepository.deleteById_GroupId(g.getGroupId());
                studentGroupRepository.delete(g);
            }

            // Group students by their enrolled subjects
            // Key: Set of subject IDs, Value: List of students enrolled in exactly those subjects
            Map<Set<UUID>, List<Student>> studentsBySubjects = new HashMap<>();
            
            for (Student student : students) {
                // Get all subjects this student is enrolled in
                List<SubjectStudent> enrollments = subjectStudentRepository.findById_StudentId(student.getStudentId());
                
                Set<UUID> subjectIds = new HashSet<>();
                for (SubjectStudent ss : enrollments) {
                    subjectIds.add(ss.getSubject().getSubjectId());
                }
                
                // Only include students who are enrolled in at least one subject
                if (!subjectIds.isEmpty()) {
                    studentsBySubjects.computeIfAbsent(subjectIds, k -> new ArrayList<>()).add(student);
                }
            }

            if (studentsBySubjects.isEmpty()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "No students are enrolled in any subjects"
                ));
            }

            logger.debug("Found {} different subject combinations", studentsBySubjects.size());

            int totalGroupsCreated = 0;
            int totalStudentsDistributed = 0;
            int groupCounter = 0;

            // For each unique subject combination, create groups
            for (Map.Entry<Set<UUID>, List<Student>> entry : studentsBySubjects.entrySet()) {
                List<Student> studentsWithSameSubjects = entry.getValue();
                
                // Calculate how many groups needed for this subject combination
                int numGroups = (int) Math.ceil((double) studentsWithSameSubjects.size() / groupSize);
                
                    logger.debug("Subject combination has {} students -> creating {} groups", studentsWithSameSubjects.size(), numGroups);
                
                // Create groups for this subject combination
                List<StudentGroup> groupsForThisCombination = new ArrayList<>();
                for (int i = 0; i < numGroups; i++) {
                    String groupName = program.getName() + "-Year" + yearOfStudy + "-Group" + (char)('A' + groupCounter);
                    StudentGroup group = new StudentGroup(program, groupName, yearOfStudy, groupSize);
                    StudentGroup saved = studentGroupRepository.save(group);
                    groupsForThisCombination.add(saved);
                    groupCounter++;
                    totalGroupsCreated++;
                    logger.info("Created group: {}", groupName);
                }

                // Distribute students with same subjects across these groups
                for (int i = 0; i < studentsWithSameSubjects.size(); i++) {
                    Student student = studentsWithSameSubjects.get(i);
                    StudentGroup group = groupsForThisCombination.get(i % numGroups);
                    
                    StudentGroupMembership membership = new StudentGroupMembership(group, student);
                        membershipRepository.save(membership);
                        totalStudentsDistributed++;
                }
            }

                logger.info("Distributed {} students into {} groups", totalStudentsDistributed, totalGroupsCreated);

            return ResponseEntity.ok(Map.of(
                    "message", "Groups created and students distributed successfully by subject enrollment",
                    "groupsCreated", totalGroupsCreated,
                    "studentsDistributed", totalStudentsDistributed,
                    "subjectCombinations", studentsBySubjects.size()
            ));

        } catch (Exception e) {
            logger.error("Failed to auto-create groups", e);
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to create groups",
                    "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 GET STUDENTS in a group (with their enrolled subjects)
    // ======================================
    @GetMapping("/{groupId}/students")
    public ResponseEntity<?> getStudentsInGroup(@PathVariable UUID groupId) {
        try {
            if (groupId == null) return ResponseEntity.badRequest().body(Map.of("error", "groupId is required"));
            Objects.requireNonNull(groupId);
            logger.debug("Fetching students in group {}", groupId);
            List<StudentGroupMembership> memberships = membershipRepository.findById_GroupId(groupId);
            
            List<Map<String, Object>> students = new ArrayList<>();
            for (StudentGroupMembership m : memberships) {
                Student s = m.getStudent();
                
                // Get student's enrolled subjects
                List<SubjectStudent> enrollments = subjectStudentRepository.findById_StudentId(s.getStudentId());
                List<Map<String, Object>> subjects = new ArrayList<>();
                for (SubjectStudent ss : enrollments) {
                    Subject subject = ss.getSubject();
                    Map<String, Object> subjectInfo = new HashMap<>();
                    subjectInfo.put("subjectId", subject.getSubjectId());
                    subjectInfo.put("name", subject.getName());
                    subjectInfo.put("code", subject.getCode());
                    subjectInfo.put("credits", subject.getCredits());
                    subjects.add(subjectInfo);
                }
                
                Map<String, Object> studentData = new HashMap<>();
                studentData.put("studentId", s.getStudentId());
                studentData.put("name", s.getName());
                studentData.put("studentNumber", s.getStudentNumber());
                studentData.put("currentYearOfStudy", s.getCurrentYearOfStudy());
                studentData.put("currentSemester", s.getCurrentSemester());
                studentData.put("enrolledSubjects", subjects);
                students.add(studentData);
            }
            
            return ResponseEntity.ok(students);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to fetch students",
                    "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 GET AVAILABLE STUDENTS (not in this group, with matching subject enrollments)
    // Filters students by: same program, same year, same semester, same subject enrollment
    // ======================================
    @GetMapping("/{groupId}/available-students")
    public ResponseEntity<?> getAvailableStudents(@PathVariable UUID groupId) {
        try {
            if (groupId == null) return ResponseEntity.badRequest().body(Map.of("error", "groupId is required"));
            Objects.requireNonNull(groupId);
            logger.debug("Fetching available students for group {}", groupId);
            StudentGroup group = studentGroupRepository.findById(groupId)
                    .orElseThrow(() -> new IllegalArgumentException("Group not found"));

            // Get students already in this group
            List<StudentGroupMembership> memberships = membershipRepository.findById_GroupId(groupId);
            Set<UUID> studentsInGroup = new HashSet<>();
            for (StudentGroupMembership m : memberships) {
                studentsInGroup.add(m.getStudent().getStudentId());
            }

            // Determine the subject enrollment pattern of this group
            // Get subjects from first student in group (all should have same subjects)
            Set<UUID> groupSubjectIds = new HashSet<>();
            if (!memberships.isEmpty()) {
                Student firstStudent = memberships.get(0).getStudent();
                List<SubjectStudent> firstStudentEnrollments = subjectStudentRepository.findById_StudentId(firstStudent.getStudentId());
                for (SubjectStudent ss : firstStudentEnrollments) {
                    groupSubjectIds.add(ss.getSubject().getSubjectId());
                }
            }

            // Find all students in same program and year
            List<Student> allStudents = studentRepository.findByProgramProgramIdAndCurrentYearOfStudy(
                    group.getProgram().getProgramId(),
                    group.getYearOfStudy()
            );

            // Filter students by matching criteria
            List<Map<String, Object>> availableStudents = new ArrayList<>();
            for (Student s : allStudents) {
                // Skip if already in group
                if (studentsInGroup.contains(s.getStudentId())) {
                    continue;
                }

                // Skip if different semester
                String targetSemester = memberships.isEmpty() ? "Winter" : memberships.get(0).getStudent().getCurrentSemester();
                if (s.getCurrentSemester() == null || !s.getCurrentSemester().equals(targetSemester)) {
                    continue;
                }

                // Get this student's enrolled subjects
                List<SubjectStudent> studentEnrollments = subjectStudentRepository.findById_StudentId(s.getStudentId());
                Set<UUID> studentSubjectIds = new HashSet<>();
                List<Map<String, Object>> subjects = new ArrayList<>();
                for (SubjectStudent ss : studentEnrollments) {
                    Subject subject = ss.getSubject();
                    studentSubjectIds.add(subject.getSubjectId());
                    
                    Map<String, Object> subjectInfo = new HashMap<>();
                    subjectInfo.put("subjectId", subject.getSubjectId());
                    subjectInfo.put("name", subject.getName());
                    subjectInfo.put("code", subject.getCode());
                    subjectInfo.put("credits", subject.getCredits());
                    subjects.add(subjectInfo);
                }

                // Only include if student has EXACT same subject enrollment as group
                // OR if group is empty (any student with at least one subject can start new pattern)
                if (groupSubjectIds.isEmpty() || studentSubjectIds.equals(groupSubjectIds)) {
                    Map<String, Object> studentData = new HashMap<>();
                    studentData.put("studentId", s.getStudentId());
                    studentData.put("name", s.getName());
                    studentData.put("studentNumber", s.getStudentNumber());
                    studentData.put("currentYearOfStudy", s.getCurrentYearOfStudy());
                    studentData.put("currentSemester", s.getCurrentSemester());
                    studentData.put("enrolledSubjects", subjects);
                    availableStudents.add(studentData);
                }
            }

            return ResponseEntity.ok(availableStudents);
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to fetch available students",
                    "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 ADD STUDENT to a group
    // ======================================
    @PostMapping("/{groupId}/students/{studentId}")
    @Transactional
    public ResponseEntity<?> addStudentToGroup(
            @PathVariable UUID groupId,
            @PathVariable UUID studentId
    ) {
        try {
            if (groupId == null || studentId == null) return ResponseEntity.badRequest().body(Map.of("error","groupId and studentId are required"));
            Objects.requireNonNull(groupId);
            Objects.requireNonNull(studentId);
            logger.debug("Adding student {} to group {}", studentId, groupId);
            StudentGroup group = studentGroupRepository.findById(groupId)
                    .orElseThrow(() -> new IllegalArgumentException("Group not found"));
            
            Student student = studentRepository.findById(studentId)
                    .orElseThrow(() -> new IllegalArgumentException("Student not found"));

            // Check if student is already in this group
            StudentGroupMembershipId id = new StudentGroupMembershipId(groupId, studentId);
            if (membershipRepository.existsById(id)) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Student is already in this group"
                ));
            }

            // Check capacity
            Long currentCount = membershipRepository.countStudentsInGroup(groupId);
            if (currentCount >= group.getMaxCapacity()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Group is at maximum capacity"
                ));
            }

            // Add student to group
            StudentGroupMembership membership = new StudentGroupMembership(group, student);
            membershipRepository.save(membership);

            return ResponseEntity.ok(Map.of(
                    "message", "Student added to group successfully"
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to add student to group",
                    "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 REMOVE STUDENT from a group
    // ======================================
    @DeleteMapping("/{groupId}/students/{studentId}")
    @Transactional
    public ResponseEntity<?> removeStudentFromGroup(
            @PathVariable UUID groupId,
            @PathVariable UUID studentId
    ) {
        try {
            if (groupId == null || studentId == null) return ResponseEntity.badRequest().body(Map.of("error","groupId and studentId are required"));
            Objects.requireNonNull(groupId);
            Objects.requireNonNull(studentId);
            logger.debug("Removing student {} from group {}", studentId, groupId);
            StudentGroupMembershipId id = new StudentGroupMembershipId(groupId, studentId);
            
            if (!membershipRepository.existsById(id)) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Student is not in this group"
                ));
            }

            membershipRepository.deleteById(id);

            return ResponseEntity.ok(Map.of(
                    "message", "Student removed from group successfully"
            ));
        } catch (Exception e) {
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to remove student from group",
                    "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 DELETE a group
    // ======================================
    @DeleteMapping("/{groupId}")
    @Transactional
    public ResponseEntity<?> deleteGroup(@PathVariable UUID groupId) {
        try {
            if (groupId == null) return ResponseEntity.badRequest().body(Map.of("error","groupId is required"));
            Objects.requireNonNull(groupId);
            logger.debug("Deleting group {}", groupId);
            membershipRepository.deleteById_GroupId(groupId);
            studentGroupRepository.deleteById(groupId);
            return ResponseEntity.ok(Map.of("message", "Group deleted successfully"));
        } catch (Exception e) {
            logger.error("Failed to delete group {}", groupId, e);
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to delete group",
                    "details", e.getMessage()
            ));
        }
    }
}
