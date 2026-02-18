package com.example.repository;

import com.example.entity.SubjectTeacher;
import com.example.entity.SubjectTeacherId;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface SubjectTeacherRepository extends JpaRepository<SubjectTeacher, SubjectTeacherId> {
    
    List<SubjectTeacher> findByIdSubjectId(UUID subjectId);
    
    List<SubjectTeacher> findByTeacher_TeacherId(UUID teacherId);
    
    void deleteByIdSubjectId(UUID subjectId);
}
