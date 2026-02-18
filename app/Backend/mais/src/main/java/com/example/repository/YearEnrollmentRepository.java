package com.example.repository;

import com.example.entity.YearEnrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface YearEnrollmentRepository extends JpaRepository<YearEnrollment, UUID> {

    List<YearEnrollment> findByStudent_StudentId(UUID studentId);

    List<YearEnrollment> findByPeriod_PeriodId(UUID periodId);

    @Query("SELECT ye FROM YearEnrollment ye WHERE ye.student.studentId = :studentId " +
           "AND ye.academicYear = :academicYear AND ye.targetYearOfStudy = :targetYear " +
           "AND ye.targetSemester = :targetSemester")
    Optional<YearEnrollment> findExistingEnrollment(
        @Param("studentId") UUID studentId,
        @Param("academicYear") String academicYear,
        @Param("targetYear") Integer targetYear,
        @Param("targetSemester") YearEnrollment.Semester targetSemester
    );
}
