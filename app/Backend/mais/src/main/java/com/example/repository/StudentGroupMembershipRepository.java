package com.example.repository;

import com.example.entity.StudentGroupMembership;
import com.example.entity.StudentGroupMembershipId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface StudentGroupMembershipRepository extends JpaRepository<StudentGroupMembership, StudentGroupMembershipId> {
    
    // Find all memberships for a specific group
    List<StudentGroupMembership> findById_GroupId(UUID groupId);
    
    // Find all groups a student belongs to
    List<StudentGroupMembership> findById_StudentId(UUID studentId);
    
    // Delete all memberships for a group
    void deleteById_GroupId(UUID groupId);
    
    // Count students in a group
    @Query("SELECT COUNT(m) FROM StudentGroupMembership m WHERE m.id.groupId = :groupId")
    Long countStudentsInGroup(UUID groupId);
}
