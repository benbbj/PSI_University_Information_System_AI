package com.example.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * ScheduleUnitEnrollment represents a student's enrollment in a specific schedule unit
 * (lecture, seminar, lab, etc.) after they have enrolled in the subject.
 */
@Entity
@Table(name = "ScheduleUnitEnrollment")
public class ScheduleUnitEnrollment {

    @Id
    @GeneratedValue
    @Column(name = "enrollment_id", updatable = false, nullable = false)
    private UUID enrollmentId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "schedule_unit_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private ScheduleUnit scheduleUnit;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "period_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Period period;

    @Column(name = "enrolled_at")
    private LocalDateTime enrolledAt;

    @Column(nullable = false)
    @Enumerated(EnumType.STRING)
    private EnrollmentStatus status = EnrollmentStatus.active;

    // Enum for enrollment status
    public enum EnrollmentStatus {
        active,
        dropped,
        completed
    }

    // Constructors
    public ScheduleUnitEnrollment() {
        this.enrolledAt = LocalDateTime.now();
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

    public EnrollmentStatus getStatus() {
        return status;
    }

    public void setStatus(EnrollmentStatus status) {
        this.status = status;
    }
}
