package com.example.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "scheduleenrollment")
@JsonIgnoreProperties({"hibernateLazyInitializer","handler"})
public class ScheduleEnrollment {

    @Id
    @GeneratedValue
    @Column(name = "enrollment_id")
    private UUID enrollmentId;

    @ManyToOne
    @JoinColumn(name = "student_id", nullable = false)
    private Student student;

    @ManyToOne
    @JoinColumn(name = "schedule_unit_id", nullable = false)
    private ScheduleUnit scheduleUnit;

    @ManyToOne
    @JoinColumn(name = "period_id")
    private Period period;

    @Column(name = "enrolled_at")
    private LocalDateTime enrolledAt;

    @Column(name = "status", length = 20)
    private String status; // enrolled, cancelled

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "approved_by")
    private User approvedBy;

    @Column(name = "approved_at")
    private LocalDateTime approvedAt;

    // Constructors
    public ScheduleEnrollment() {
        this.enrolledAt = LocalDateTime.now();
        this.status = "enrolled";
    }

    // Getters and Setters
    public UUID getEnrollmentId() {
        return enrollmentId;
    }

    public void setEnrollmentId(UUID enrollmentId) {
        this.enrollmentId = enrollmentId;
    }

    public Student getStudent() {
        return student;
    }

    public void setStudent(Student student) {
        this.student = student;
    }

    public ScheduleUnit getScheduleUnit() {
        return scheduleUnit;
    }

    public void setScheduleUnit(ScheduleUnit scheduleUnit) {
        this.scheduleUnit = scheduleUnit;
    }

    public Period getPeriod() {
        return period;
    }

    public void setPeriod(Period period) {
        this.period = period;
    }

    public LocalDateTime getEnrolledAt() {
        return enrolledAt;
    }

    public void setEnrolledAt(LocalDateTime enrolledAt) {
        this.enrolledAt = enrolledAt;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
    }

    public User getApprovedBy() {
        return approvedBy;
    }

    public void setApprovedBy(User approvedBy) {
        this.approvedBy = approvedBy;
    }

    public LocalDateTime getApprovedAt() {
        return approvedAt;
    }

    public void setApprovedAt(LocalDateTime approvedAt) {
        this.approvedAt = approvedAt;
    }
}
