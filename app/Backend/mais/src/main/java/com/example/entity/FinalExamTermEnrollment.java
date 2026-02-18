package com.example.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * FinalExamTermEnrollment represents a student's enrollment in a specific exam term.
 */
@Entity
@Table(name = "FinalExamTermEnrollment", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"term_id", "student_id"})
})
public class FinalExamTermEnrollment {

    @Id
    @GeneratedValue
    @Column(name = "enrollment_id", updatable = false, nullable = false)
    private UUID enrollmentId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "term_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private FinalExamTerm term;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Student student;

    @Column(name = "enrolled_at")
    private LocalDateTime enrolledAt;

    @Column(nullable = false)
    private String status = "enrolled"; // enrolled, cancelled, completed

    // Constructors
    public FinalExamTermEnrollment() {
        this.enrolledAt = LocalDateTime.now();
    }

    // Getters and Setters
    public UUID getEnrollmentId() {
        return enrollmentId;
    }

    public void setEnrollmentId(UUID enrollmentId) {
        this.enrollmentId = enrollmentId;
    }

    public FinalExamTerm getTerm() {
        return term;
    }

    public void setTerm(FinalExamTerm term) {
        this.term = term;
    }

    public Student getStudent() {
        return student;
    }

    public void setStudent(Student student) {
        this.student = student;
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
}
