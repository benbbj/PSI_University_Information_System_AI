package com.example.repository;

import com.example.entity.SubjectStudent;
import com.example.entity.SubjectStudentId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SubjectStudentRepository extends JpaRepository<SubjectStudent, SubjectStudentId> {
    
    // Find all subjects for a student
    List<SubjectStudent> findById_StudentId(UUID studentId);
    
    // Find all students enrolled in a subject
    List<SubjectStudent> findById_SubjectId(UUID subjectId);
    
    // Count students in a subject
    @Query("SELECT COUNT(ss) FROM SubjectStudent ss WHERE ss.subject.subjectId = :subjectId")
    Long countStudentsInSubject(UUID subjectId);
    
    // Delete all enrollments for a student
    void deleteById_StudentId(UUID studentId);
    
    // Delete all enrollments for a subject
    void deleteById_SubjectId(UUID subjectId);
}
