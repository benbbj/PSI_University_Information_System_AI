package com.example.entity;

import jakarta.persistence.*;
import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

@Embeddable
public class SubjectTeacherId implements Serializable {
    private static final long serialVersionUID = 1L;
    
    @Column(name = "subject_id")
    private UUID subjectId;

    @Column(name = "teacher_id")
    private UUID teacherId;

    @Column(name = "period_id")
    private UUID periodId;

    // Constructors
    public SubjectTeacherId() {}

    @Deprecated
    public SubjectTeacherId(UUID subjectId, UUID teacherId) {
        this.subjectId = subjectId;
        this.teacherId = teacherId;
        this.periodId = null;
    }

    public SubjectTeacherId(UUID subjectId, UUID teacherId, UUID periodId) {
        this.subjectId = subjectId;
        this.teacherId = teacherId;
        this.periodId = periodId;
    }

    // Getters & Setters
    public UUID getSubjectId() { return subjectId; }
    public void setSubjectId(UUID subjectId) { this.subjectId = subjectId; }

    public UUID getTeacherId() { return teacherId; }
    public void setTeacherId(UUID teacherId) { this.teacherId = teacherId; }

    public UUID getPeriodId() { return periodId; }
    public void setPeriodId(UUID periodId) { this.periodId = periodId; }

    // equals & hashCode
    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        SubjectTeacherId that = (SubjectTeacherId) o;
        return Objects.equals(subjectId, that.subjectId) && 
               Objects.equals(teacherId, that.teacherId) &&
               Objects.equals(periodId, that.periodId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(subjectId, teacherId, periodId);
    }
}
