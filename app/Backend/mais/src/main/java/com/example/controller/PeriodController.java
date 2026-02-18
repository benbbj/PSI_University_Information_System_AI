package com.example.controller;

import com.example.entity.Period;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import com.example.repository.PeriodRepository;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Map;
import java.util.Optional;
import java.util.UUID;

import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.transaction.annotation.Transactional;

@RestController
@RequestMapping("/admin/periods")
public class PeriodController {

    private static final Logger logger = LoggerFactory.getLogger(PeriodController.class);

    private final PeriodRepository periodRepository;

    public PeriodController(PeriodRepository periodRepository) {
        this.periodRepository = periodRepository;
    }

    @GetMapping
    public List<Period> listAll() {
        logger.debug("GET /admin/periods - listAll called");
        return periodRepository.findAll();
    }

    @GetMapping("/active")
    public Period getActive() {
        logger.debug("GET /admin/periods/active - getActive called");
        List<Period> active = periodRepository.findByInProgressTrueOrderByCreatedAtDesc();
        if (active == null || active.isEmpty()) return null;
        return active.get(0);
    }

    @GetMapping("/{periodId}")
    public Optional<Period> getById(@PathVariable java.util.UUID periodId) {
        logger.debug("GET /admin/periods/" + periodId + " - getById called");
        return periodRepository.findById(periodId);
    }

    @PostMapping
    @Transactional
    public ResponseEntity<Period> create(@RequestBody Map<String, Object> body) {
        logger.info("POST /admin/periods - create called: {}", body);
        Period period = new Period();
        if (body.containsKey("name")) period.setName((String) body.get("name"));
        if (body.containsKey("academicYear")) period.setAcademicYear((String) body.get("academicYear"));
        if (body.containsKey("semester")) {
            try { period.setSemester(Period.Semester.valueOf((String) body.get("semester"))); } catch (Exception ignored) {}
        }
        // accept both camelCase and snake_case for in-progress flag
        boolean inProgress = false;
        if (body.containsKey("inProgress")) inProgress = Boolean.TRUE.equals(body.get("inProgress"));
        if (body.containsKey("in_progress")) inProgress = Boolean.TRUE.equals(body.get("in_progress"));
        period.setInProgress(inProgress);

        // no start/end date fields — DB does not have these columns

        // if activating this period, deactivate others first
        if (period.isInProgress()) {
            List<Period> all = periodRepository.findAll();
            for (Period other : all) {
                if (other.isInProgress()) {
                    other.setInProgress(false);
                    periodRepository.save(other);
                }
            }
        }

        Period saved = periodRepository.save(period);
        logger.info("Created Period {}", saved.getPeriodId());
        return new ResponseEntity<>(saved, HttpStatus.CREATED);
    }

    @PutMapping("/{id}")
    @Transactional
    public ResponseEntity<Period> update(@PathVariable UUID id, @RequestBody Map<String, Object> body) {
        logger.info("PUT /admin/periods/{} - update called: {}", id, body);
        Optional<Period> existing = periodRepository.findById(id);
        if (existing.isEmpty()) return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        Period p = existing.get();
        if (body.containsKey("name")) p.setName((String) body.get("name"));
        if (body.containsKey("academicYear")) p.setAcademicYear((String) body.get("academicYear"));
        if (body.containsKey("semester")) {
            try { p.setSemester(Period.Semester.valueOf((String) body.get("semester"))); } catch (Exception ignored) {}
        }
        // accept both camelCase and snake_case for in-progress flag
        boolean willActivate = false;
        if (body.containsKey("inProgress")) { willActivate = Boolean.TRUE.equals(body.get("inProgress")); p.setInProgress(willActivate); }
        if (body.containsKey("in_progress")) { willActivate = Boolean.TRUE.equals(body.get("in_progress")); p.setInProgress(willActivate); }

        // no start/end date fields on update either

        // if activating this period, deactivate others first
        if (willActivate) {
            List<Period> all = periodRepository.findAll();
            for (Period other : all) {
                if (!other.getPeriodId().equals(p.getPeriodId()) && other.isInProgress()) {
                    other.setInProgress(false);
                    periodRepository.save(other);
                }
            }
        }

        Period saved = periodRepository.save(p);
        logger.info("Updated Period {}", saved.getPeriodId());
        return ResponseEntity.ok(saved);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        logger.info("DELETE /admin/periods/{} - delete called", id);
        if (!periodRepository.existsById(id)) return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        periodRepository.deleteById(id);
        logger.info("Deleted Period {}", id);
        return new ResponseEntity<>(HttpStatus.NO_CONTENT);
    }

    @PatchMapping("/{id}/toggle-active")
    public ResponseEntity<Period> toggleActive(@PathVariable UUID id) {
        logger.info("PATCH /admin/periods/{}/toggle-active - called", id);
        Optional<Period> existing = periodRepository.findById(id);
        if (existing.isEmpty()) return new ResponseEntity<>(HttpStatus.NOT_FOUND);
        Period p = existing.get();
        boolean newState = !p.isInProgress();
        if (newState) {
            // deactivate other periods so only one is active
            List<Period> all = periodRepository.findAll();
            for (Period other : all) {
                if (!other.getPeriodId().equals(p.getPeriodId()) && other.isInProgress()) {
                    other.setInProgress(false);
                    periodRepository.save(other);
                }
            }
        }
        p.setInProgress(newState);
        Period saved = periodRepository.save(p);
        logger.info("Toggled active for Period {} -> {}", p.getPeriodId(), saved.isInProgress());
        return ResponseEntity.ok(saved);
    }
}
