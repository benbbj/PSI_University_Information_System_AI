package com.example.controller;

import com.example.entity.EnrollmentPeriod;
import com.example.entity.Period;
import com.example.repository.PeriodRepository;
import com.example.repository.EnrollmentPeriodRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/enrollment-periods")
public class EnrollmentPeriodPublicController {

    @Autowired
    private PeriodRepository periodRepository;

    @Autowired
    private com.example.service.EnrollmentPeriodService enrollmentPeriodService;

    private static final org.slf4j.Logger logger = org.slf4j.LoggerFactory.getLogger(EnrollmentPeriodPublicController.class);

    @GetMapping("/active")
    public ResponseEntity<?> getActiveEnrollmentPeriods() {
        try {
                // Read canonical academic periods from Period table and map to EnrollmentPeriod DTO shape.
                List<Period> inProgress = periodRepository.findByInProgressTrueOrderByCreatedAtDesc();
                List<Period> base = (inProgress != null && !inProgress.isEmpty()) ? inProgress : periodRepository.findAll();

                List<EnrollmentPeriod> mapped = base.stream().map(p -> {
                    EnrollmentPeriod ep = new EnrollmentPeriod();
                    ep.setPeriodId(p.getPeriodId());
                    ep.setName(p.getName());
                    ep.setAcademicYear(p.getAcademicYear());
                    try { ep.setSemester(EnrollmentPeriod.Semester.valueOf(p.getSemester().name())); } catch (Exception ex) {}
                    ep.setInProgress(p.isInProgress());
                    ep.setActive(p.isInProgress()); // if period is in progress, expose as active
                    ep.setCreatedAt(p.getCreatedAt());
                    ep.setUpdatedAt(p.getUpdatedAt());
                    return enrollmentPeriodService.normalizePeriod(ep);
                }).toList();

                return ResponseEntity.ok(mapped);
        } catch (Exception e) {
            logger.error("Failed to fetch active enrollment periods", e);
            return ResponseEntity.internalServerError().body(java.util.Map.of("error", e.getMessage()));
        }
    }
}
