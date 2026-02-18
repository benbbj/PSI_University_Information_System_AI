package com.example.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

@Embeddable
public class StudentGroupMembershipId implements Serializable {
    private static final long serialVersionUID = 1L;
    
    @Column(name = "group_id")
    private UUID groupId;

    @Column(name = "student_id")
    private UUID studentId;

    public StudentGroupMembershipId() {}

    public StudentGroupMembershipId(UUID groupId, UUID studentId) {
        this.groupId = groupId;
        this.studentId = studentId;
    }

    // Getters, Setters, equals, hashCode
    public UUID getGroupId() {
        return groupId;
    }

    public void setGroupId(UUID groupId) {
        this.groupId = groupId;
    }

    public UUID getStudentId() {
        return studentId;
    }

    public void setStudentId(UUID studentId) {
        this.studentId = studentId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof StudentGroupMembershipId)) return false;
        StudentGroupMembershipId that = (StudentGroupMembershipId) o;
        return Objects.equals(groupId, that.groupId) && Objects.equals(studentId, that.studentId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(groupId, studentId);
    }
}
