package com.example.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.UUID;

/**
 * SubjectGrade stores all grades for a student in a subject.
 * Stores numeric points (0-100) for:
 * - zapocetPoints: Credit/zápočet points
 * - examPoints: Exam/skúška points
 * - finalPoints: Total points (sum based on subject evaluation type)
 * - finalGrade: Letter grade (A-FX) calculated from finalPoints
 * 
 * Example for "Zapocet + Skuska" (40% zapocet, 60% exam):
 * - zapocetPoints = 35/40 points
 * - examPoints = 50/60 points
 * - finalPoints = 85/100 (total)
 * - finalGrade = "A" (calculated from finalPoints)
 */
@Entity
@Table(name = "SubjectGrade", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"subject_id", "student_id", "period_id"})
})
public class SubjectGrade {

    @Id
    @GeneratedValue
    @Column(name = "grade_id", updatable = false, nullable = false)
    private UUID gradeId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "subject_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Subject subject;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "student_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Student student;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "teacher_id", nullable = false)
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Teacher teacher;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "period_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Period period;

    // Zápočet (Credit) points (0-100)
    @Column(name = "zapocet_points")
    private Integer zapocetPoints;

    @Column(name = "zapocet_date")
    private LocalDate zapocetDate;

    // Exam points (0-100)
    @Column(name = "exam_points")
    private Integer examPoints;

    @Column(name = "exam_date")
    private LocalDate examDate;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "exam_term_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private FinalExamTerm examTerm;

    // Final points (0-100, sum of zapocet and exam based on percentages)
    @Column(name = "final_points")
    private Integer finalPoints;

    // Final grade (letter: A, B, C, D, E, FX)
    @Column(name = "final_grade", length = 5)
    private String finalGrade;

    @Column(name = "final_grade_date")
    private LocalDate finalGradeDate;

    // Metadata
    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    // Constructors
    public SubjectGrade() {
        this.createdAt = LocalDateTime.now();
        this.updatedAt = LocalDateTime.now();
    }

    // Getters and Setters
    public UUID getGradeId() {
        return gradeId;
    }

    public void setGradeId(UUID gradeId) {
        this.gradeId = gradeId;
    }

    public Subject getSubject() {
        return subject;
    }

    public void setSubject(Subject subject) {
        this.subject = subject;
    }

    public Student getStudent() {
        return student;
    }

    public void setStudent(Student student) {
        this.student = student;
    }

    public Teacher getTeacher() {
        return teacher;
    }

    public void setTeacher(Teacher teacher) {
        this.teacher = teacher;
    }

    public Integer getZapocetPoints() {
        return zapocetPoints;
    }

    public void setZapocetPoints(Integer zapocetPoints) {
        this.zapocetPoints = zapocetPoints;
    }

    public LocalDate getZapocetDate() {
        return zapocetDate;
    }

    public void setZapocetDate(LocalDate zapocetDate) {
        this.zapocetDate = zapocetDate;
    }

    public Integer getExamPoints() {
        return examPoints;
    }

    public void setExamPoints(Integer examPoints) {
        this.examPoints = examPoints;
    }

    public LocalDate getExamDate() {
        return examDate;
    }

    public void setExamDate(LocalDate examDate) {
        this.examDate = examDate;
    }

    public FinalExamTerm getExamTerm() {
        return examTerm;
    }

    public void setExamTerm(FinalExamTerm examTerm) {
        this.examTerm = examTerm;
    }

    public Integer getFinalPoints() {
        return finalPoints;
    }

    public void setFinalPoints(Integer finalPoints) {
        this.finalPoints = finalPoints;
    }

    public String getFinalGrade() {
        return finalGrade;
    }

    public void setFinalGrade(String finalGrade) {
        this.finalGrade = finalGrade;
    }

    public LocalDate getFinalGradeDate() {
        return finalGradeDate;
    }

    public void setFinalGradeDate(LocalDate finalGradeDate) {
        this.finalGradeDate = finalGradeDate;
    }

    public String getNotes() {
        return notes;
    }

    public void setNotes(String notes) {
        this.notes = notes;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }

    public LocalDateTime getUpdatedAt() {
        return updatedAt;
    }

    public void setUpdatedAt(LocalDateTime updatedAt) {
        this.updatedAt = updatedAt;
    }

    public Period getPeriod() {
        return period;
    }

    public void setPeriod(Period period) {
        this.period = period;
    }

    /**
     * Calculate letter grade from points (0-100)
     * A: 92-100
     * B: 83-91
     * C: 74-82
     * D: 65-73
     * E: 56-64
     * FX: 0-55
     */
    public static String calculateLetterGrade(int points) {
        if (points >= 92) return "A";
        if (points >= 83) return "B";
        if (points >= 74) return "C";
        if (points >= 65) return "D";
        if (points >= 56) return "E";
        return "FX";
    }

    @PreUpdate
    public void preUpdate() {
        this.updatedAt = LocalDateTime.now();
    }
}
