package com.example.repository;

import com.example.entity.ScheduleUnitStudentGroup;
import com.example.entity.ScheduleUnitStudentGroupId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ScheduleUnitStudentGroupRepository extends JpaRepository<ScheduleUnitStudentGroup, ScheduleUnitStudentGroupId> {
    
    // Find all groups assigned to a schedule unit
    List<ScheduleUnitStudentGroup> findById_ScheduleUnitId(UUID scheduleUnitId);
    
    // Find all schedule units for a group
    List<ScheduleUnitStudentGroup> findById_GroupId(UUID groupId);
    
    // Delete all assignments for a schedule unit
    void deleteById_ScheduleUnitId(UUID scheduleUnitId);
}
