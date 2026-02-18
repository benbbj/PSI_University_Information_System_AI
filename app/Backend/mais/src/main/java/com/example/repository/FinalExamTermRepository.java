package com.example.repository;

import com.example.entity.FinalExamTerm;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.LocalDate;
import java.util.List;
import java.util.UUID;

public interface FinalExamTermRepository extends JpaRepository<FinalExamTerm, UUID> {

    // Find all terms for a subject (active and inactive)
    List<FinalExamTerm> findBySubject_SubjectId(UUID subjectId);

    // Find all active terms for a subject
    List<FinalExamTerm> findBySubject_SubjectIdAndIsActiveTrue(UUID subjectId);

    // Find all terms created by a teacher
    List<FinalExamTerm> findByTeacher_TeacherId(UUID teacherId);

    // Find all active terms for a teacher's subjects
    @Query("SELECT fet FROM FinalExamTerm fet WHERE fet.teacher.teacherId = :teacherId AND fet.isActive = true ORDER BY fet.examDate, fet.startTime")
    List<FinalExamTerm> findActiveTermsByTeacher(@Param("teacherId") UUID teacherId);

    // Find upcoming active terms for a subject
    @Query("SELECT fet FROM FinalExamTerm fet WHERE fet.subject.subjectId = :subjectId AND fet.isActive = true AND fet.examDate >= :fromDate ORDER BY fet.examDate, fet.startTime")
    List<FinalExamTerm> findUpcomingTermsBySubject(@Param("subjectId") UUID subjectId, @Param("fromDate") LocalDate fromDate);

    // Find all terms for a subject with room and teacher info
    @Query("SELECT fet FROM FinalExamTerm fet LEFT JOIN FETCH fet.room LEFT JOIN FETCH fet.teacher WHERE fet.subject.subjectId = :subjectId")
    List<FinalExamTerm> findBySubjectWithDetails(@Param("subjectId") UUID subjectId);
}
