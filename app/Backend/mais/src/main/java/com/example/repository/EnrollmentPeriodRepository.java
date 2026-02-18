package com.example.repository;

import com.example.entity.EnrollmentPeriod;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDateTime;
import java.util.List;
import java.util.UUID;

public interface EnrollmentPeriodRepository extends JpaRepository<EnrollmentPeriod, UUID> {

    // Find all active periods
    List<EnrollmentPeriod> findByIsActiveTrueOrderByStartDateDesc();

    // Find by enrollment type
    List<EnrollmentPeriod> findByEnrollmentTypeOrderByStartDateDesc(EnrollmentPeriod.EnrollmentType enrollmentType);

    // Find in-progress periods by type (new column `in_progress`)
    List<EnrollmentPeriod> findByEnrollmentTypeAndInProgressTrueOrderByStartDateDesc(EnrollmentPeriod.EnrollmentType enrollmentType);

    // Find any in-progress periods regardless of type
    List<EnrollmentPeriod> findByInProgressTrueOrderByStartDateDesc();

    // Find active periods by type
    List<EnrollmentPeriod> findByEnrollmentTypeAndIsActiveTrueOrderByStartDateDesc(EnrollmentPeriod.EnrollmentType enrollmentType);

    // Find by academic year and semester
    List<EnrollmentPeriod> findByAcademicYearAndSemesterOrderByStartDateDesc(String academicYear, EnrollmentPeriod.Semester semester);

    // Find by program
    List<EnrollmentPeriod> findByProgram_ProgramIdOrderByStartDateDesc(UUID programId);

    // Find by faculty
    List<EnrollmentPeriod> findByFaculty_IdOrderByStartDateDesc(UUID facultyId);

    // Check if enrollment period is currently open for specific criteria
    @Query("SELECT ep FROM EnrollmentPeriod ep WHERE " +
           "ep.enrollmentType = :enrollmentType AND " +
           "ep.isActive = true AND " +
           "ep.startDate <= :now AND ep.endDate >= :now AND " +
           "(:programId IS NULL OR ep.program IS NULL OR ep.program.programId = :programId) AND " +
           "(:yearOfStudy IS NULL OR ep.yearOfStudy IS NULL OR ep.yearOfStudy = :yearOfStudy)")
    List<EnrollmentPeriod> findOpenPeriodsForStudent(
        @Param("enrollmentType") EnrollmentPeriod.EnrollmentType enrollmentType,
        @Param("programId") UUID programId,
        @Param("yearOfStudy") Integer yearOfStudy,
        @Param("now") LocalDateTime now
    );

    // Find overlapping periods (for validation when creating new period)
    @Query("SELECT ep FROM EnrollmentPeriod ep WHERE " +
           "ep.enrollmentType = :enrollmentType AND " +
           "((ep.startDate <= :endDate AND ep.endDate >= :startDate)) AND " +
           "(:programId IS NULL OR ep.program IS NULL OR ep.program.programId = :programId) AND " +
           "(:yearOfStudy IS NULL OR ep.yearOfStudy IS NULL OR ep.yearOfStudy = :yearOfStudy)")
    List<EnrollmentPeriod> findOverlappingPeriods(
        @Param("enrollmentType") EnrollmentPeriod.EnrollmentType enrollmentType,
        @Param("programId") UUID programId,
        @Param("yearOfStudy") Integer yearOfStudy,
        @Param("startDate") LocalDateTime startDate,
        @Param("endDate") LocalDateTime endDate
    );
}
