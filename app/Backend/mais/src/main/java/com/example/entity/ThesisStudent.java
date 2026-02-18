package com.example.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "ThesisStudent")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class ThesisStudent {

    @Id
    @GeneratedValue
    @Column(name = "thesis_student_id", updatable = false, nullable = false)
    private UUID thesisStudentId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "thesis_id", nullable = false)
    @JsonIgnoreProperties({"thesisStudents", "supervisor", "consultant", "opponent", "faculty", "program", "hibernateLazyInitializer", "handler"})
    private Thesis thesis;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    @JsonIgnoreProperties({"user", "program", "hibernateLazyInitializer", "handler"})
    private Student student;

    @Column(name = "assigned_at")
    private LocalDateTime assignedAt;

    @Column(length = 50)
    private String role; // "Author" or "Co-Author"

    @Column(name = "is_primary")
    private Boolean isPrimary; // True for primary author, false for co-authors

    // ====== Getters & Setters ======
    public UUID getThesisStudentId() {
        return thesisStudentId;
    }

    public void setThesisStudentId(UUID thesisStudentId) {
        this.thesisStudentId = thesisStudentId;
    }

    public Thesis getThesis() {
        return thesis;
    }

    public void setThesis(Thesis thesis) {
        this.thesis = thesis;
    }

    public Student getStudent() {
        return student;
    }

    public void setStudent(Student student) {
        this.student = student;
    }

    public LocalDateTime getAssignedAt() {
        return assignedAt;
    }

    public void setAssignedAt(LocalDateTime assignedAt) {
        this.assignedAt = assignedAt;
    }

    public String getRole() {
        return role;
    }

    public void setRole(String role) {
        this.role = role;
    }

    public Boolean getIsPrimary() {
        return isPrimary;
    }

    public void setIsPrimary(Boolean isPrimary) {
        this.isPrimary = isPrimary;
    }
}
