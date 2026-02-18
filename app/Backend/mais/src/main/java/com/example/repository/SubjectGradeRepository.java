package com.example.repository;

import com.example.entity.SubjectGrade;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SubjectGradeRepository extends JpaRepository<SubjectGrade, UUID> {

    // Find grade for a specific student in a subject
    Optional<SubjectGrade> findBySubject_SubjectIdAndStudent_StudentId(UUID subjectId, UUID studentId);

    // Find grade for a specific student in a subject within a specific enrollment period
    Optional<SubjectGrade> findBySubject_SubjectIdAndStudent_StudentIdAndPeriod_PeriodId(UUID subjectId, UUID studentId, UUID periodId);

    // Find all grades for a student
    List<SubjectGrade> findByStudent_StudentId(UUID studentId);

    // Find all grades for a student in a specific enrollment period
    List<SubjectGrade> findByStudent_StudentIdAndPeriod_PeriodId(UUID studentId, UUID periodId);

    // Find all grades for a subject
    List<SubjectGrade> findBySubject_SubjectId(UUID subjectId);

    // Find all grades assigned by a teacher
    List<SubjectGrade> findByTeacher_TeacherId(UUID teacherId);

    // Find grades with complete final grade for a student
    @Query("SELECT g FROM SubjectGrade g WHERE g.student.studentId = :studentId AND g.finalGrade IS NOT NULL")
    List<SubjectGrade> findCompletedGradesByStudent(@Param("studentId") UUID studentId);

    // Find students with grades for a subject (with student details)
    @Query("SELECT g FROM SubjectGrade g LEFT JOIN FETCH g.student WHERE g.subject.subjectId = :subjectId")
    List<SubjectGrade> findBySubjectWithStudents(@Param("subjectId") UUID subjectId);

    // Find students with grades for a subject needing final grade calculation
    @Query("SELECT g FROM SubjectGrade g WHERE g.subject.subjectId = :subjectId AND g.finalGrade IS NULL AND (g.zapocetPoints IS NOT NULL OR g.examPoints IS NOT NULL)")
    List<SubjectGrade> findPendingFinalGrades(@Param("subjectId") UUID subjectId);
}
