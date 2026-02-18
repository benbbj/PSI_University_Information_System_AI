package com.example.repository;

import com.example.entity.ThesisStudent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface ThesisStudentRepository extends JpaRepository<ThesisStudent, UUID> {
    
    // Find all students assigned to a thesis
    @Query("SELECT ts FROM ThesisStudent ts WHERE ts.thesis.thesisId = :thesisId")
    List<ThesisStudent> findByThesisId(@Param("thesisId") UUID thesisId);
    
    // Find all theses for a student
    @Query("SELECT ts FROM ThesisStudent ts WHERE ts.student.studentId = :studentId")
    List<ThesisStudent> findByStudentId(@Param("studentId") UUID studentId);
    
    // Find primary author for a thesis
    @Query("SELECT ts FROM ThesisStudent ts WHERE ts.thesis.thesisId = :thesisId AND ts.isPrimary = true")
    Optional<ThesisStudent> findPrimaryAuthor(@Param("thesisId") UUID thesisId);
    
    // Check if student is already assigned to a thesis
    @Query("SELECT ts FROM ThesisStudent ts WHERE ts.thesis.thesisId = :thesisId AND ts.student.studentId = :studentId")
    Optional<ThesisStudent> findByThesisAndStudent(@Param("thesisId") UUID thesisId, @Param("studentId") UUID studentId);
}
