package com.example.repository;

import com.example.entity.Thesis;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.UUID;

@Repository
public interface ThesisRepository extends JpaRepository<Thesis, UUID> {
    
    // Find all theses by supervisor
    @Query("SELECT t FROM Thesis t WHERE t.supervisor.teacherId = :teacherId")
    List<Thesis> findBySupervisorId(@Param("teacherId") UUID teacherId);
    
    // Find all theses by consultant
    @Query("SELECT t FROM Thesis t WHERE t.consultant.teacherId = :teacherId")
    List<Thesis> findByConsultantId(@Param("teacherId") UUID teacherId);
    
    // Find all theses by opponent
    @Query("SELECT t FROM Thesis t WHERE t.opponent.teacherId = :teacherId")
    List<Thesis> findByOpponentId(@Param("teacherId") UUID teacherId);
    
    // Find all theses by status
    List<Thesis> findByStatus(String status);
    
    // Find all theses by type
    List<Thesis> findByType(String type);
    
    // Find all theses by faculty
    @Query("SELECT t FROM Thesis t WHERE t.faculty.id = :facultyId")
    List<Thesis> findByFacultyId(@Param("facultyId") UUID facultyId);
    
    // Find theses assigned to a specific student
    @Query("SELECT t FROM Thesis t JOIN t.thesisStudents ts WHERE ts.student.studentId = :studentId")
    List<Thesis> findByStudentId(@Param("studentId") UUID studentId);
    
    // Search theses by title or description
    @Query("SELECT t FROM Thesis t WHERE LOWER(t.title) LIKE LOWER(CONCAT('%', :searchTerm, '%')) " +
           "OR LOWER(t.description) LIKE LOWER(CONCAT('%', :searchTerm, '%'))")
    List<Thesis> searchTheses(@Param("searchTerm") String searchTerm);
}
