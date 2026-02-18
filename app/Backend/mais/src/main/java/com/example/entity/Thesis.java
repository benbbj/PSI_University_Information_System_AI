package com.example.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.LocalDate;
import java.time.LocalDateTime;
import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "Thesis")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Thesis {

    @Id
    @GeneratedValue
    @Column(name = "thesis_id", updatable = false, nullable = false)
    private UUID thesisId;

    @Column(nullable = false, length = 500)
    private String title;

    @Column(length = 500)
    private String subtitle;

    @Column(nullable = false, length = 50)
    private String type; // "Bakalárska práca" or "Diplomová práca"

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(columnDefinition = "TEXT")
    private String instructions;

    @Column(columnDefinition = "TEXT")
    private String keywords;

    @Column(name = "abstract", columnDefinition = "TEXT")
    private String abstract_;

    // Teachers
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "supervisor_id", nullable = false)
    @JsonIgnoreProperties({"faculty", "user", "hibernateLazyInitializer", "handler"})
    private Teacher supervisor;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "consultant_id")
    @JsonIgnoreProperties({"faculty", "user", "hibernateLazyInitializer", "handler"})
    private Teacher consultant;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "opponent_id")
    @JsonIgnoreProperties({"faculty", "user", "hibernateLazyInitializer", "handler"})
    private Teacher opponent;

    // Academic info
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "faculty_id", nullable = false)
    @JsonIgnoreProperties({"teachers", "students", "dekan", "hibernateLazyInitializer", "handler"})
    private Faculty faculty;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "program_id")
    @JsonIgnoreProperties({"faculty", "hibernateLazyInitializer", "handler"})
    private Program program;

    @Column(length = 255)
    private String department;

    // Languages
    @Column(name = "primary_lang", length = 2)
    private String primaryLang; // "SK" or "EN"

    @Column(name = "secondary_lang", length = 2)
    private String secondaryLang; // "SK" or "EN"

    // Status and dates
    @Column(length = 20)
    private String status; // "Available", "Assigned", "In Progress", "Submitted", "Defended", "Completed", "Cancelled"

    @Column(name = "created_at")
    private LocalDateTime createdAt;

    @Column(name = "updated_at")
    private LocalDateTime updatedAt;

    @Column(name = "assigned_at")
    private LocalDateTime assignedAt;

    @Column(name = "submission_date")
    private LocalDateTime submissionDate;

    @Column(name = "defense_date")
    private LocalDate defenseDate;

    private LocalDate deadline;

    // Originality check
    @Column(name = "originality_check_date")
    private LocalDate originalityCheckDate;

    @Column(name = "originality_score", precision = 5, scale = 2)
    private BigDecimal originalityScore;

    @Column(name = "originality_link", columnDefinition = "TEXT")
    private String originalityLink;

    // Additional
    @Column(name = "additional_info", columnDefinition = "TEXT")
    private String additionalInfo;

    @Column(name = "file_path", columnDefinition = "TEXT")
    private String filePath;

    @Column(length = 2)
    private String grade; // Final grade: A, B, C, D, E, FX

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "period_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
    private Period period;

    // Students (M:N relationship)
    @OneToMany(mappedBy = "thesis", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnoreProperties({"thesis", "student"})
    private List<ThesisStudent> thesisStudents = new ArrayList<>();

    // ====== Getters & Setters ======
    public UUID getThesisId() {
        return thesisId;
    }

    public void setThesisId(UUID thesisId) {
        this.thesisId = thesisId;
    }

    public String getTitle() {
        return title;
    }

    public void setTitle(String title) {
        this.title = title;
    }

    public String getSubtitle() {
        return subtitle;
    }

    public void setSubtitle(String subtitle) {
        this.subtitle = subtitle;
    }

    public String getType() {
        return type;
    }

    public void setType(String type) {
        this.type = type;
    }

    public String getDescription() {
        return description;
    }

    public void setDescription(String description) {
        this.description = description;
    }

    public String getInstructions() {
        return instructions;
    }

    public void setInstructions(String instructions) {
        this.instructions = instructions;
    }

    public String getKeywords() {
        return keywords;
    }

    public void setKeywords(String keywords) {
        this.keywords = keywords;
    }

    public String getAbstract_() {
        return abstract_;
    }

    public void setAbstract_(String abstract_) {
        this.abstract_ = abstract_;
    }

    public Teacher getSupervisor() {
        return supervisor;
    }

    public void setSupervisor(Teacher supervisor) {
        this.supervisor = supervisor;
    }

    public Teacher getConsultant() {
        return consultant;
    }

    public void setConsultant(Teacher consultant) {
        this.consultant = consultant;
    }

    public Teacher getOpponent() {
        return opponent;
    }

    public void setOpponent(Teacher opponent) {
        this.opponent = opponent;
    }

    public Faculty getFaculty() {
        return faculty;
    }

    public void setFaculty(Faculty faculty) {
        this.faculty = faculty;
    }

    public Program getProgram() {
        return program;
    }

    public void setProgram(Program program) {
        this.program = program;
    }

    public String getDepartment() {
        return department;
    }

    public void setDepartment(String department) {
        this.department = department;
    }

    public String getPrimaryLang() {
        return primaryLang;
    }

    public void setPrimaryLang(String primaryLang) {
        this.primaryLang = primaryLang;
    }

    public String getSecondaryLang() {
        return secondaryLang;
    }

    public void setSecondaryLang(String secondaryLang) {
        this.secondaryLang = secondaryLang;
    }

    public String getStatus() {
        return status;
    }

    public void setStatus(String status) {
        this.status = status;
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

    public LocalDateTime getAssignedAt() {
        return assignedAt;
    }

    public void setAssignedAt(LocalDateTime assignedAt) {
        this.assignedAt = assignedAt;
    }

    public LocalDateTime getSubmissionDate() {
        return submissionDate;
    }

    public void setSubmissionDate(LocalDateTime submissionDate) {
        this.submissionDate = submissionDate;
    }

    public LocalDate getDefenseDate() {
        return defenseDate;
    }

    public void setDefenseDate(LocalDate defenseDate) {
        this.defenseDate = defenseDate;
    }

    public LocalDate getDeadline() {
        return deadline;
    }

    public void setDeadline(LocalDate deadline) {
        this.deadline = deadline;
    }

    public LocalDate getOriginalityCheckDate() {
        return originalityCheckDate;
    }

    public void setOriginalityCheckDate(LocalDate originalityCheckDate) {
        this.originalityCheckDate = originalityCheckDate;
    }

    public BigDecimal getOriginalityScore() {
        return originalityScore;
    }

    public void setOriginalityScore(BigDecimal originalityScore) {
        this.originalityScore = originalityScore;
    }

    public String getOriginalityLink() {
        return originalityLink;
    }

    public void setOriginalityLink(String originalityLink) {
        this.originalityLink = originalityLink;
    }

    public String getAdditionalInfo() {
        return additionalInfo;
    }

    public void setAdditionalInfo(String additionalInfo) {
        this.additionalInfo = additionalInfo;
    }

    public String getFilePath() {
        return filePath;
    }

    public void setFilePath(String filePath) {
        this.filePath = filePath;
    }

    public String getGrade() {
        return grade;
    }

    public void setGrade(String grade) {
        this.grade = grade;
    }

    public Period getPeriod() { return period; }
    public void setPeriod(Period period) { this.period = period; }

    public List<ThesisStudent> getThesisStudents() {
        return thesisStudents;
    }

    public void setThesisStudents(List<ThesisStudent> thesisStudents) {
        this.thesisStudents = thesisStudents;
    }
}
