package com.example.repository;

import com.example.entity.Student;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface StudentRepository extends JpaRepository<Student, UUID> {
    @Query("SELECT s FROM Student s JOIN FETCH s.user WHERE s.studentId = :id")
    Optional<Student> findByIdWithUser(@Param("id") UUID id);

    @Query("SELECT s FROM Student s JOIN FETCH s.user u JOIN FETCH s.faculty f")
    List<Student> findAllWithUserAndFaculty();
    
    // ✅ NEW: all students in a specific program (with user & faculty eagerly fetched)
    @Query("""
      select s from Student s
      join fetch s.user u
      join fetch s.faculty f
      where s.program.programId = :programId
      order by s.name asc
    """)
    List<Student> findAllByProgramIdWithUserAndFaculty(@Param("programId") UUID programId);
    
    // Find students by program and year (regardless of semester)
    List<Student> findByProgramProgramIdAndCurrentYearOfStudy(UUID programId, Integer currentYearOfStudy);

    // Find student by user ID
    Optional<Student> findByUser_UserId(UUID userId);

}
