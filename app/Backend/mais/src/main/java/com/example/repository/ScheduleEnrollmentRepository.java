package com.example.repository;

import com.example.entity.ScheduleEnrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ScheduleEnrollmentRepository extends JpaRepository<ScheduleEnrollment, UUID> {

    // Find all enrollments for a specific schedule unit
    List<ScheduleEnrollment> findByScheduleUnitScheduleUnitIdAndStatus(UUID scheduleUnitId, String status);

    // Find all enrollments for a specific student
    List<ScheduleEnrollment> findByStudentStudentIdAndStatus(UUID studentId, String status);

    // Find enrollment for specific student and schedule unit
    java.util.Optional<ScheduleEnrollment> findByStudentStudentIdAndScheduleUnitScheduleUnitId(UUID studentId, UUID scheduleUnitId);

    // Get all enrollments for a period
    List<ScheduleEnrollment> findByPeriodPeriodId(UUID periodId);

    // Get all schedule units for a student in a specific period
    @Query("SELECT se FROM ScheduleEnrollment se WHERE se.student.studentId = :studentId AND se.period.periodId = :periodId AND se.status = 'enrolled'")
    List<ScheduleEnrollment> findByStudentAndPeriod(@Param("studentId") UUID studentId, @Param("periodId") UUID periodId);
}
