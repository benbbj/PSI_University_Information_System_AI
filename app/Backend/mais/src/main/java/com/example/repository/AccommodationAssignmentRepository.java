package com.example.repository;

import com.example.entity.AccommodationAssignment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface AccommodationAssignmentRepository extends JpaRepository<AccommodationAssignment, UUID> {
}
