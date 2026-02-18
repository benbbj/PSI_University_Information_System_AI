package com.example.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.util.*;

@Entity
@JsonIgnoreProperties({"hibernateLazyInitializer","handler"})
@Table(name = "Program", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"faculty_id", "name"})
})
public class Program {

    @Id
    @GeneratedValue
    @Column(name = "program_id", updatable = false, nullable = false)
    private UUID programId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "faculty_id", nullable = false)
    @JsonIgnoreProperties({"programs", "teachers", "students", "hibernateLazyInitializer", "handler"})
    private Faculty faculty;

    @OneToMany(mappedBy = "program", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnoreProperties({"program", "faculty", "hibernateLazyInitializer", "handler"})
    private Set<Subject> subjects = new HashSet<>();

    @OneToMany(mappedBy = "program", cascade = CascadeType.ALL, orphanRemoval = true)
    @JsonIgnoreProperties({"program", "faculty", "hibernateLazyInitializer", "handler"})
    private Set<Student> students = new HashSet<>();


    @Column(nullable = false)
    private String name;
    private String description;
    @Column(name = "study_type")
    private String studyType; // Bc, Mgr, PhD
    @Column(name = "duration_years")
    private int durationYears = 3;
    @Column(name = "info")
    private String info;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "leading_teacher_id")
    @JsonIgnoreProperties({"faculty", "programs", "hibernateLazyInitializer", "handler"})
    private Teacher leadingTeacher;

    // ===== Getters & Setters =====
    public UUID getProgramId() { return programId; }
    public void setProgramId(UUID programId) { this.programId = programId; }

    public Faculty getFaculty() { return faculty; }
    public void setFaculty(Faculty faculty) { this.faculty = faculty; }
    
    public Set<Subject> getSubjects() { return subjects; }
    public void setSubjects(Set<Subject> subjects) { this.subjects = subjects; }

    public Set<Student> getStudents() { return students; }
    public void setStudents(Set<Student> students) { this.students = students; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }

    public String getStudyType() { return studyType; }
    public void setStudyType(String studyType) { this.studyType = studyType; }

    public int getDurationYears() { return durationYears; }
    public void setDurationYears(int durationYears) { this.durationYears = durationYears; }

    public String getInfo() { return info; }
    public void setInfo(String info) { this.info = info; }

    public Teacher getLeadingTeacher() { return leadingTeacher; }
    public void setLeadingTeacher(Teacher leadingTeacher) { this.leadingTeacher = leadingTeacher; }
}
