package com.example.repository;

import com.example.entity.Teacher;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Repository
public interface TeacherRepository extends JpaRepository<Teacher, UUID> {
    // TeacherRepository.java
    @Query("SELECT t FROM Teacher t JOIN FETCH t.user u JOIN FETCH t.faculty f WHERE t.teacherId = :id")
    Optional<Teacher> findByIdWithUserAndFaculty(@Param("id") UUID id);

    @Query("SELECT t FROM Teacher t JOIN FETCH t.user u JOIN FETCH t.faculty f")
    List<Teacher> findAllWithUserAndFaculty();

}
