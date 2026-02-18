package com.example.repository;

import com.example.entity.Enrollment;
import com.example.entity.Enrollment.EnrollmentType;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface EnrollmentRepository extends JpaRepository<Enrollment, UUID> {
    List<Enrollment> findByEnrollmentTypeOrderByStartDateDesc(EnrollmentType enrollmentType);
    List<Enrollment> findByEnrollmentTypeAndIsActiveTrueOrderByStartDateDesc(EnrollmentType enrollmentType);

    List<Enrollment> findByPeriod_PeriodIdAndEnrollmentType(UUID periodId, EnrollmentType enrollmentType);

    List<Enrollment> findByPeriod_PeriodId(UUID periodId);

    List<Enrollment> findByPeriod_PeriodIdAndEnrollmentTypeAndIsActiveTrueOrderByStartDateDesc(UUID periodId, EnrollmentType enrollmentType);

    // Find any active enrollments for a given period (regardless of enrollment type)
    List<Enrollment> findByPeriod_PeriodIdAndIsActiveTrueOrderByStartDateDesc(UUID periodId);

    @Query("SELECT e FROM Enrollment e WHERE " +
           "e.enrollmentType = :enrollmentType AND " +
           "e.isActive = true AND " +
           "e.startDate <= :now AND e.endDate >= :now AND " +
           "(:programId IS NULL OR e.program IS NULL OR e.program.programId = :programId) AND " +
           "(:yearOfStudy IS NULL OR e.yearOfStudy IS NULL OR e.yearOfStudy = :yearOfStudy)")
    List<Enrollment> findOpenEnrollmentsForStudent(
        @Param("enrollmentType") EnrollmentType enrollmentType,
        @Param("programId") UUID programId,
        @Param("yearOfStudy") Integer yearOfStudy,
        @Param("now") LocalDateTime now
    );
}
