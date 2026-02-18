package com.example.repository;

import java.util.List;
import java.util.UUID;

import org.springframework.data.jpa.repository.JpaRepository;

import com.example.entity.Subject;

public interface SubjectRepository extends JpaRepository<Subject, UUID> {

    // Find all subjects for a specific program
    List<Subject> findByProgram_ProgramId(UUID programId);

    // Find all subjects for a program and a specific year
    List<Subject> findByProgram_ProgramIdAndYear(UUID programId, int year);

    // Find by program, year and semester
    List<Subject> findByProgram_ProgramIdAndYearAndSemester(UUID programId, int year, String semester);
    
    // Alternative naming for consistency
    List<Subject> findByProgramProgramIdAndYearAndSemester(UUID programId, Integer year, String semester);
    
    // Find subjects for same program/year/semester
    List<Subject> findByProgramProgramIdAndYearAndSemester(UUID programId, int year, String semester);
}
