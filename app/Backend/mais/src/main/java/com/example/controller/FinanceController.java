package com.example.controller;

import com.example.entity.PaymentTransaction;
import com.example.entity.StudentCharge;
import com.example.repository.PaymentTransactionRepository;
import com.example.repository.StudentChargeRepository;
import com.example.repository.StudentRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.math.BigDecimal;
import java.util.List;
import java.util.Optional;
import java.util.UUID;
import java.util.Objects;
import java.util.Map;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

@RestController
@RequestMapping("/api/finance")
public class FinanceController {

    @Autowired
    private StudentChargeRepository chargeRepository;

    @Autowired
    private PaymentTransactionRepository paymentRepository;

    @Autowired
    private StudentRepository studentRepository;

    private static final Logger logger = LoggerFactory.getLogger(FinanceController.class);

    @GetMapping("/student/{studentId}/charges")
    public ResponseEntity<List<StudentCharge>> charges(@PathVariable UUID studentId) {
        if (studentId == null) return ResponseEntity.badRequest().build();
        Objects.requireNonNull(studentId);
        if (!studentRepository.existsById(studentId)) return ResponseEntity.notFound().build();
        List<StudentCharge> list = chargeRepository.findByStudent_StudentId(studentId);
        return ResponseEntity.ok(list);
    }

    @PostMapping("/pay")
    public ResponseEntity<?> pay(@RequestBody PayDto dto) {
        try {
            if (dto == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing payload"));
            if (dto.chargeId == null) return ResponseEntity.badRequest().body(Map.of("error", "Missing chargeId"));
            Objects.requireNonNull(dto.chargeId);

            Optional<StudentCharge> scOpt = chargeRepository.findById(dto.chargeId);
            if (scOpt.isEmpty()) return ResponseEntity.badRequest().body(Map.of("error", "Charge not found"));
            StudentCharge sc = scOpt.get();

            PaymentTransaction tx = new PaymentTransaction();
            tx.setCharge(sc);
            tx.setAmount(dto.amount == null ? sc.getAmount() : dto.amount);
            tx.setCurrency(sc.getCurrency());
            tx.setPaymentMethod(dto.paymentMethod);
            tx.setReference(dto.reference);
            paymentRepository.save(tx);

            // mark charge paid
            sc.setStatus(StudentCharge.Status.paid);
            chargeRepository.save(sc);

            return ResponseEntity.ok(tx);
        } catch (Exception e) {
            logger.error("Failed to process payment", e);
            return ResponseEntity.internalServerError().body(Map.of("error", e.getMessage()));
        }
    }

    public static class PayDto {
        public java.util.UUID chargeId;
        public BigDecimal amount;
        public String paymentMethod;
        public String reference;
    }
}
