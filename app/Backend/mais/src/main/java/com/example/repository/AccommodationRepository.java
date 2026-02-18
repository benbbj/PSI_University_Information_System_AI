package com.example.repository;

import com.example.entity.Accommodation;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface AccommodationRepository extends JpaRepository<Accommodation, UUID> {
}
