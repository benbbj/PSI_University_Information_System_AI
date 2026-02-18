package com.example.repository;

import com.example.entity.FeeType;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface FeeTypeRepository extends JpaRepository<FeeType, UUID> {
    Optional<FeeType> findByCode(String code);
}
