package com.example.service;

import com.example.entity.AccommodationAssignment;
import com.example.entity.AccommodationRequest;
import com.example.repository.AccommodationAssignmentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;

@Service
public class AccommodationService {

    @Autowired
    private AccommodationAssignmentRepository assignmentRepository;

    public AccommodationAssignment approveRequest(AccommodationRequest req) {
        if (req == null) return null;
        AccommodationAssignment a = new AccommodationAssignment();
        a.setRequest(req);
        a.setStudent(req.getStudent());
        a.setPeriod(req.getPeriod());
        a.setAssignedAt(LocalDateTime.now());
        a.setStatus(AccommodationAssignment.Status.active);
        // unit and notes left null — assignment logic can be enhanced later
        return assignmentRepository.save(a);
    }
}
