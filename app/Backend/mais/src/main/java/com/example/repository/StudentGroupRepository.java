package com.example.repository;

import com.example.entity.StudentGroup;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface StudentGroupRepository extends JpaRepository<StudentGroup, UUID> {
    
    // Find all groups for a specific program
    List<StudentGroup> findByProgramProgramId(UUID programId);
    
    // Find groups by program and year
    List<StudentGroup> findByProgramProgramIdAndYearOfStudy(UUID programId, Integer yearOfStudy);
}
