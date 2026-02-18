package com.example.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "StudentGroup")
public class StudentGroup {

    @Id
    @GeneratedValue
    @Column(name = "group_id", updatable = false, nullable = false)
    private UUID groupId;

    @ManyToOne
    @JoinColumn(name = "program_id", nullable = false)
    private Program program;

    @Column(nullable = false, length = 100)
    private String name; // e.g., "INF-Year1-GroupA"

    @Column(name = "year_of_study", nullable = false)
    private Integer yearOfStudy;

    @Column(name = "max_capacity")
    private Integer maxCapacity = 20;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    // Constructors
    public StudentGroup() {}

    public StudentGroup(Program program, String name, Integer yearOfStudy, Integer maxCapacity) {
        this.program = program;
        this.name = name;
        this.yearOfStudy = yearOfStudy;
        this.maxCapacity = maxCapacity;
    }

    // Getters and Setters
    public UUID getGroupId() {
        return groupId;
    }

    public void setGroupId(UUID groupId) {
        this.groupId = groupId;
    }

    public Program getProgram() {
        return program;
    }

    public void setProgram(Program program) {
        this.program = program;
    }

    public String getName() {
        return name;
    }

    public void setName(String name) {
        this.name = name;
    }

    public Integer getYearOfStudy() {
        return yearOfStudy;
    }

    public void setYearOfStudy(Integer yearOfStudy) {
        this.yearOfStudy = yearOfStudy;
    }

    public Integer getMaxCapacity() {
        return maxCapacity;
    }

    public void setMaxCapacity(Integer maxCapacity) {
        this.maxCapacity = maxCapacity;
    }

    public LocalDateTime getCreatedAt() {
        return createdAt;
    }

    public void setCreatedAt(LocalDateTime createdAt) {
        this.createdAt = createdAt;
    }
}
