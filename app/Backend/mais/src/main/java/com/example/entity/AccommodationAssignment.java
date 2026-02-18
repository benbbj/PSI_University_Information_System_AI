package com.example.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "AccommodationAssignment")
public class AccommodationAssignment {

    @Id
    @GeneratedValue
    @Column(name = "assignment_id", updatable = false, nullable = false)
    private UUID assignmentId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "request_id")
    @com.fasterxml.jackson.annotation.JsonIgnore
    private AccommodationRequest request;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "unit_id")
    @com.fasterxml.jackson.annotation.JsonIgnore
    private AccommodationUnit unit;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "period_id", nullable = false)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private Period period;

    @Column(name = "assigned_at")
    private LocalDateTime assignedAt = LocalDateTime.now();

    @Column(name = "released_at")
    private LocalDateTime releasedAt;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private Status status = Status.active;

    @Column(columnDefinition = "TEXT")
    private String notes;

    public enum Status { active, released, cancelled }

    // Getters / Setters
    public UUID getAssignmentId() { return assignmentId; }
    public void setAssignmentId(UUID assignmentId) { this.assignmentId = assignmentId; }

    public AccommodationRequest getRequest() { return request; }
    public void setRequest(AccommodationRequest request) { this.request = request; }

    @com.fasterxml.jackson.annotation.JsonProperty("requestId")
    public java.util.UUID getRequestId() {
        return request != null ? request.getRequestId() : null;
    }

    public Student getStudent() { return student; }
    public void setStudent(Student student) { this.student = student; }

    @com.fasterxml.jackson.annotation.JsonProperty("studentId")
    public java.util.UUID getStudentId() {
        return student != null ? student.getStudentId() : null;
    }

    public AccommodationUnit getUnit() { return unit; }
    public void setUnit(AccommodationUnit unit) { this.unit = unit; }

    @com.fasterxml.jackson.annotation.JsonProperty("unitId")
    public java.util.UUID getUnitId() {
        return unit != null ? unit.getUnitId() : null;
    }

    public Period getPeriod() { return period; }
    public void setPeriod(Period period) { this.period = period; }

    @com.fasterxml.jackson.annotation.JsonProperty("periodId")
    public java.util.UUID getPeriodId() {
        return period != null ? period.getPeriodId() : null;
    }

    public LocalDateTime getAssignedAt() { return assignedAt; }
    public void setAssignedAt(LocalDateTime assignedAt) { this.assignedAt = assignedAt; }

    public LocalDateTime getReleasedAt() { return releasedAt; }
    public void setReleasedAt(LocalDateTime releasedAt) { this.releasedAt = releasedAt; }

    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
