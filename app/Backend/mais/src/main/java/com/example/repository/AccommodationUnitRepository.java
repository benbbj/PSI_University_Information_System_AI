package com.example.repository;

import com.example.entity.AccommodationUnit;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface AccommodationUnitRepository extends JpaRepository<AccommodationUnit, UUID> {
    Optional<AccommodationUnit> findFirstByRoomTypeAndIsAvailableTrue(String roomType);
}
