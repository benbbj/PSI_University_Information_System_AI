package com.example.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;

@Entity
@Table(name = "StudentGroupMembership")
public class StudentGroupMembership {

    @EmbeddedId
    private StudentGroupMembershipId id;

    @ManyToOne
    @MapsId("groupId")
    @JoinColumn(name = "group_id")
    private StudentGroup group;

    @ManyToOne
    @MapsId("studentId")
    @JoinColumn(name = "student_id")
    private Student student;

    @Column(name = "assigned_at")
    private LocalDateTime assignedAt = LocalDateTime.now();

    // Constructors
    public StudentGroupMembership() {}

    public StudentGroupMembership(StudentGroup group, Student student) {
        this.group = group;
        this.student = student;
        this.id = new StudentGroupMembershipId(group.getGroupId(), student.getStudentId());
    }

    // Getters and Setters
    public StudentGroupMembershipId getId() {
        return id;
    }

    public void setId(StudentGroupMembershipId id) {
        this.id = id;
    }

    public StudentGroup getGroup() {
        return group;
    }

    public void setGroup(StudentGroup group) {
        this.group = group;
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
}
