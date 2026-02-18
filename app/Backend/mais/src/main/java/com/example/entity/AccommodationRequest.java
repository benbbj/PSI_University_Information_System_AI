package com.example.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "AccommodationRequest")
public class AccommodationRequest {

    @Id
    @GeneratedValue
    @Column(name = "request_id", updatable = false, nullable = false)
    private UUID requestId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "period_id", nullable = false)
    @com.fasterxml.jackson.annotation.JsonIgnore
    private Period period;

    @Column(name = "requested_at")
    private LocalDateTime requestedAt = LocalDateTime.now();

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private Status status = Status.pending;

    @Column(name = "preferred_room_type")
    private String preferredRoomType;

    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "processed_at")
    private LocalDateTime processedAt;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "processed_by")
    @com.fasterxml.jackson.annotation.JsonIgnore
    private User processedBy;

    public enum Status { pending, approved, rejected, cancelled }

    // Getters / Setters
    public UUID getRequestId() { return requestId; }
    public void setRequestId(UUID requestId) { this.requestId = requestId; }

    public Student getStudent() { return student; }
    public void setStudent(Student student) { this.student = student; }

    @com.fasterxml.jackson.annotation.JsonProperty("studentId")
    public java.util.UUID getStudentId() {
        return student != null ? student.getStudentId() : null;
    }

    public Period getPeriod() { return period; }
    public void setPeriod(Period period) { this.period = period; }

    @com.fasterxml.jackson.annotation.JsonProperty("periodId")
    public java.util.UUID getPeriodId() {
        return period != null ? period.getPeriodId() : null;
    }

    public LocalDateTime getRequestedAt() { return requestedAt; }
    public void setRequestedAt(LocalDateTime requestedAt) { this.requestedAt = requestedAt; }

    public Status getStatus() { return status; }
    public void setStatus(Status status) { this.status = status; }

    public String getPreferredRoomType() { return preferredRoomType; }
    public void setPreferredRoomType(String preferredRoomType) { this.preferredRoomType = preferredRoomType; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public LocalDateTime getProcessedAt() { return processedAt; }
    public void setProcessedAt(LocalDateTime processedAt) { this.processedAt = processedAt; }

    public User getProcessedBy() { return processedBy; }
    public void setProcessedBy(User processedBy) { this.processedBy = processedBy; }

    @com.fasterxml.jackson.annotation.JsonProperty("processedById")
    public java.util.UUID getProcessedById() {
        return processedBy != null ? processedBy.getUserId() : null;
    }
}
