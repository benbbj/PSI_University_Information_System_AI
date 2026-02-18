package com.example.repository;

import com.example.entity.Period;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface PeriodRepository extends JpaRepository<Period, UUID> {
    List<Period> findByInProgressTrueOrderByCreatedAtDesc();
    List<Period> findByAcademicYearAndSemesterOrderByCreatedAtDesc(String academicYear, Period.Semester semester);
}
