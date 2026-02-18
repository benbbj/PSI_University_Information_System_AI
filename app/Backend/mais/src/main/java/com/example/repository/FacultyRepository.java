package com.example.repository;

import com.example.entity.Faculty;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;
import java.util.Optional;

public interface FacultyRepository extends JpaRepository<Faculty, UUID> {
    Optional<Faculty> findByName(String name);
}
