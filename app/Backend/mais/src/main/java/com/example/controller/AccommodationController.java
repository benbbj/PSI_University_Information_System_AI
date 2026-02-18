package com.example.controller;

import com.example.entity.Accommodation;
import com.example.entity.AccommodationUnit;
import com.example.repository.AccommodationRepository;
import com.example.repository.AccommodationUnitRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

@RestController
@RequestMapping("/api/accommodation")
public class AccommodationController {

    @Autowired
    private AccommodationRepository accommodationRepository;

    @Autowired
    private AccommodationUnitRepository unitRepository;

    @GetMapping("/list")
    public List<Accommodation> list() {
        return accommodationRepository.findAll();
    }

    @GetMapping("/{id}/units")
    public ResponseEntity<List<AccommodationUnit>> units(@PathVariable UUID id) {
        if (id == null) return ResponseEntity.badRequest().build();
        Optional<Accommodation> ac = accommodationRepository.findById(id);
        if (ac.isEmpty()) return ResponseEntity.notFound().build();
        List<AccommodationUnit> units = unitRepository.findAll().stream()
                .filter(u -> {
                    var acc = u.getAccommodation();
                    return acc != null && id.equals(acc.getAccommodationId());
                })
                .toList();
        return ResponseEntity.ok(units);
    }
}
