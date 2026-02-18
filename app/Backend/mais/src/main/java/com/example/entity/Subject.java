package com.example.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "Subject", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"program_id", "name", "year", "semester"})
})
public class Subject {

    @Id
    @GeneratedValue
    @Column(name = "subject_id", updatable = false, nullable = false)
    private UUID subjectId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "program_id", nullable = false)
    @JsonIgnoreProperties({"subjects", "faculty", "hibernateLazyInitializer", "handler"})
    private Program program;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "faculty_id", nullable = false)
    @JsonIgnoreProperties({"subjects", "teachers", "students", "hibernateLazyInitializer", "handler"})
    private Faculty faculty;

    @Column(nullable = false)
    private String name;

    @Column(nullable = false)
    private int credits = 5;

    @Column(nullable = false)
    private int year;

    @Column(nullable = false)
    private String semester; // Winter / Summer

    @Column(name = "code")
    private String code; // Course code (e.g., "IZP-01")

    @Column(name = "evaluation_type")
    private String evaluationType; // e.g., "Zapocet + Skuska"

    @Column(name = "zapocet_percent")
    private String zapocetPercent; // e.g., "40%"

    @Column(name = "exam_percent")
    private String examPercent; // e.g., "60%"

    // ===== Getters & Setters =====
    public UUID getSubjectId() { return subjectId; }
    public void setSubjectId(UUID subjectId) { this.subjectId = subjectId; }

    public Program getProgram() { return program; }
    public void setProgram(Program program) { this.program = program; }

    public Faculty getFaculty() { return faculty; }
    public void setFaculty(Faculty faculty) { this.faculty = faculty; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public int getCredits() { return credits; }
    public void setCredits(int credits) { this.credits = credits; }

    public int getYear() { return year; }
    public void setYear(int year) { this.year = year; }

    public String getSemester() { return semester; }
    public void setSemester(String semester) { this.semester = semester; }

    public String getCode() { return code; }
    public void setCode(String code) { this.code = code; }

    public String getEvaluationType() { return evaluationType; }
    public void setEvaluationType(String evaluationType) { this.evaluationType = evaluationType; }

    public String getZapocetPercent() { return zapocetPercent; }
    public void setZapocetPercent(String zapocetPercent) { this.zapocetPercent = zapocetPercent; }

    public String getExamPercent() { return examPercent; }
    public void setExamPercent(String examPercent) { this.examPercent = examPercent; }
}
