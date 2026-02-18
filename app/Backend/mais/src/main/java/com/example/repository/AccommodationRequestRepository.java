package com.example.repository;

import com.example.entity.AccommodationRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface AccommodationRequestRepository extends JpaRepository<AccommodationRequest, UUID> {
	java.util.Optional<AccommodationRequest> findByStudent_StudentIdAndPeriod_PeriodId(java.util.UUID studentId, java.util.UUID periodId);
}
