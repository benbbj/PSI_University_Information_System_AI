package com.example.entity;

import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

@Embeddable
public class SubjectStudentId implements Serializable {
    private static final long serialVersionUID = 1L;

    private UUID subjectId;
    private UUID studentId;
    private UUID periodId;

    public SubjectStudentId() {}

    /**
     * Deprecated two-arg constructor left for migration compatibility. Prefer the 3-arg constructor
     * which explicitly includes the enrollment period.
     */
    @Deprecated
    public SubjectStudentId(UUID subjectId, UUID studentId) {
        this.subjectId = subjectId;
        this.studentId = studentId;
        this.periodId = null;
    }

    public SubjectStudentId(UUID subjectId, UUID studentId, UUID periodId) {
        this.subjectId = subjectId;
        this.studentId = studentId;
        this.periodId = periodId;
    }

    public UUID getSubjectId() {
        return subjectId;
    }

    public void setSubjectId(UUID subjectId) {
        this.subjectId = subjectId;
    }

    public UUID getStudentId() {
        return studentId;
    }

    public void setStudentId(UUID studentId) {
        this.studentId = studentId;
    }

    public UUID getPeriodId() {
        return periodId;
    }

    public void setPeriodId(UUID periodId) {
        this.periodId = periodId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (o == null || getClass() != o.getClass()) return false;
        SubjectStudentId that = (SubjectStudentId) o;
         return Objects.equals(subjectId, that.subjectId) &&
             Objects.equals(studentId, that.studentId) &&
             Objects.equals(periodId, that.periodId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(subjectId, studentId, periodId);
    }
}
