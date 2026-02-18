package com.example.controller;

import com.example.entity.Period;
import com.example.repository.PeriodRepository;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

@RestController
@RequestMapping("/api/periods")
public class PeriodPublicController {

    private static final Logger logger = LoggerFactory.getLogger(PeriodPublicController.class);
    private final PeriodRepository periodRepository;

    public PeriodPublicController(PeriodRepository periodRepository) {
        this.periodRepository = periodRepository;
    }

    @GetMapping
    public List<Period> listAll() {
        logger.debug("GET /api/periods - listAll called");
        return periodRepository.findAll();
    }

    @GetMapping("/active")
    public Period getActive() {
        logger.debug("GET /api/periods/active - getActive called");
        List<Period> active = periodRepository.findByInProgressTrueOrderByCreatedAtDesc();
        if (active == null || active.isEmpty()) return null;
        return active.get(0);
    }
}
