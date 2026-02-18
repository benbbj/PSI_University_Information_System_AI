package com.example.repository;

import com.example.entity.ScheduleUnitEnrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ScheduleUnitEnrollmentRepository extends JpaRepository<ScheduleUnitEnrollment, UUID> {

    // Find all enrollments by student
    List<ScheduleUnitEnrollment> findByStudent_StudentIdOrderByEnrolledAtDesc(UUID studentId);

    // Find all active enrollments by student
    List<ScheduleUnitEnrollment> findByStudent_StudentIdAndStatusOrderByEnrolledAtDesc(
        UUID studentId, 
        ScheduleUnitEnrollment.EnrollmentStatus status
    );

    // Find all enrollments for a schedule unit
    List<ScheduleUnitEnrollment> findByScheduleUnit_ScheduleUnitIdOrderByEnrolledAtAsc(UUID scheduleUnitId);

    // Find all active enrollments for a schedule unit
    List<ScheduleUnitEnrollment> findByScheduleUnit_ScheduleUnitIdAndStatus(
        UUID scheduleUnitId, 
        ScheduleUnitEnrollment.EnrollmentStatus status
    );

    // Find specific enrollment for student and schedule unit
    Optional<ScheduleUnitEnrollment> findByStudent_StudentIdAndScheduleUnit_ScheduleUnitId(
        UUID studentId, 
        UUID scheduleUnitId
    );

    // Count active enrollments for a schedule unit
    @Query("SELECT COUNT(sue) FROM ScheduleUnitEnrollment sue WHERE sue.scheduleUnit.scheduleUnitId = :scheduleUnitId AND sue.status = 'active'")
    long countActiveEnrollmentsByScheduleUnit(@Param("scheduleUnitId") UUID scheduleUnitId);

    // Find all schedule units a student is enrolled in for a subject
    @Query("SELECT sue FROM ScheduleUnitEnrollment sue WHERE sue.student.studentId = :studentId " +
           "AND sue.scheduleUnit.subject.subjectId = :subjectId AND sue.status = 'active'")
    List<ScheduleUnitEnrollment> findStudentEnrollmentsForSubject(
        @Param("studentId") UUID studentId, 
        @Param("subjectId") UUID subjectId
    );

    // Find enrollments by enrollment period
    List<ScheduleUnitEnrollment> findByPeriod_PeriodIdOrderByEnrolledAtDesc(UUID periodId);

    // Check if student is enrolled in schedule unit
    @Query("SELECT CASE WHEN COUNT(sue) > 0 THEN true ELSE false END FROM ScheduleUnitEnrollment sue " +
           "WHERE sue.student.studentId = :studentId AND sue.scheduleUnit.scheduleUnitId = :scheduleUnitId AND sue.status = 'active'")
    boolean isStudentEnrolledInScheduleUnit(@Param("studentId") UUID studentId, @Param("scheduleUnitId") UUID scheduleUnitId);

    // Check for schedule conflicts (same day/time overlap)
    @Query("SELECT sue FROM ScheduleUnitEnrollment sue WHERE sue.student.studentId = :studentId " +
           "AND sue.status = 'active' " +
           "AND sue.scheduleUnit.dayOfWeek = :dayOfWeek " +
           "AND ((sue.scheduleUnit.startTime < :endTime AND sue.scheduleUnit.endTime > :startTime))")
    List<ScheduleUnitEnrollment> findScheduleConflicts(
        @Param("studentId") UUID studentId,
        @Param("dayOfWeek") String dayOfWeek,
        @Param("startTime") java.sql.Timestamp startTime,
        @Param("endTime") java.sql.Timestamp endTime
    );
}
