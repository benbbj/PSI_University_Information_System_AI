package com.example.entity;

import com.fasterxml.jackson.annotation.JsonIgnore;
import com.fasterxml.jackson.annotation.JsonProperty;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDateTime;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "StudentCharge")
public class StudentCharge {

    @Id
    @GeneratedValue
    @Column(name = "charge_id", updatable = false, nullable = false)
    private UUID chargeId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    @JsonIgnore
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "period_id")
    @JsonIgnore
    private Period period;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "fee_type_id", nullable = false)
    @JsonIgnore
    private FeeType feeType;

    @Column(nullable = false)
    private BigDecimal amount;

    private String currency = "EUR";

    @Column(columnDefinition = "TEXT")
    private String description;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "related_assignment_id")
    @JsonIgnore
    private AccommodationAssignment relatedAssignment;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    @Column(name = "due_date")
    private LocalDate dueDate;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private Status status = Status.pending;

    public enum Status { pending, paid, waived, cancelled }

    // Getters / Setters
    public UUID getChargeId() { return chargeId; }
    public void setChargeId(UUID chargeId) { this.chargeId = chargeId; }

    public Student getStudent() { return student; }
    public void setStudent(Student student) { this.student = student; }

    @JsonProperty("studentId")
    public java.util.UUID getStudentId() {
        return student != null ? student.getStudentId() : null;
    }

    public Period getPeriod() { return period; }
    public void setPeriod(Period period) { this.period = period; }

    public FeeType getFeeType() { return feeType; }
    public void setFeeType(FeeType feeType) { this.feeType = feeType; }

    @JsonProperty("feeTypeId")
    public java.util.UUID getFeeTypeId() {
        return feeType != null ? feeType.getFeeTypeId() : null;
    }

    public BigDecimal getAmount() { return amount; }
    public void setAmount(BigDecimal amount) { this.amount = amount; }

    public String getCurrency() { return currency; }
    public void setCurrency(String currency) { this.currency = currency; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public AccommodationAssignment getRelatedAssignment() { return relatedAssignment; }
    public void setRelatedAssignment(AccommodationAssignment relatedAssignment) { this.relatedAssignment = relatedAssignment; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }

    public LocalDate getDueDate() { return dueDate; }
    public void setDueDate(LocalDate dueDate) { this.dueDate = dueDate; }

    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }

    @JsonProperty("periodId")
    public java.util.UUID getPeriodId() {
        return period != null ? period.getPeriodId() : null;
    }

    @JsonProperty("relatedAssignmentId")
    public java.util.UUID getRelatedAssignmentId() {
        return relatedAssignment != null ? relatedAssignment.getAssignmentId() : null;
    }
}
