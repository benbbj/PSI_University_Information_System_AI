package com.example.repository;

import com.example.entity.Program;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.*;

public interface ProgramRepository extends JpaRepository<Program, UUID> {

    @Query("""
      select distinct p from Program p
      left join fetch p.faculty f
      left join fetch p.leadingTeacher t
      order by p.name asc
    """)
    List<Program> findAllWithFacultyAndTeacher();

    @Query("""
      select distinct p from Program p
      left join fetch p.faculty f
      left join fetch p.leadingTeacher t
      left join fetch p.subjects s
      left join fetch p.students st
      where p.programId = :id
    """)
    Optional<Program> findByIdWithSubjectsAndStudents(@Param("id") UUID id);
    
    @Query("SELECT p FROM Program p WHERE p.faculty.id = :facultyId AND p.name = :name")
    Optional<Program> findByFacultyIdAndName(@Param("facultyId") UUID facultyId, @Param("name") String name);
}
