package com.example.repository;

import com.example.entity.FinalExamTermEnrollment;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FinalExamTermEnrollmentRepository extends JpaRepository<FinalExamTermEnrollment, UUID> {

    // Find all enrollments for a specific term
    List<FinalExamTermEnrollment> findByTerm_TermId(UUID termId);

    // Find all enrollments for a student
    List<FinalExamTermEnrollment> findByStudent_StudentId(UUID studentId);

    // Find active enrollments for a student
    List<FinalExamTermEnrollment> findByStudent_StudentIdAndStatus(UUID studentId, String status);

    // Check if student is enrolled in a specific term
    Optional<FinalExamTermEnrollment> findByTerm_TermIdAndStudent_StudentId(UUID termId, UUID studentId);

    // Count enrolled students for a term
    @Query("SELECT COUNT(e) FROM FinalExamTermEnrollment e WHERE e.term.termId = :termId AND e.status = 'enrolled'")
    long countEnrolledByTerm(@Param("termId") UUID termId);

    // Find all enrollments for a term with student details
    @Query("SELECT e FROM FinalExamTermEnrollment e LEFT JOIN FETCH e.student WHERE e.term.termId = :termId")
    List<FinalExamTermEnrollment> findByTermWithStudents(@Param("termId") UUID termId);

    // Find student's enrollments for a specific subject
    @Query("SELECT e FROM FinalExamTermEnrollment e WHERE e.student.studentId = :studentId AND e.term.subject.subjectId = :subjectId")
    List<FinalExamTermEnrollment> findByStudentAndSubject(@Param("studentId") UUID studentId, @Param("subjectId") UUID subjectId);
}
