package com.example.repository;

import com.example.entity.Actuality;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;
import java.util.List;
import java.util.UUID;

@Repository
public interface ActualityRepository extends JpaRepository<Actuality, UUID> {
    List<Actuality> findByTargetInAndIsActiveTrueOrderByDatePublishedDesc(List<String> targets);
    List<Actuality> findByIsActiveTrueOrderByDatePublishedDesc();
}
