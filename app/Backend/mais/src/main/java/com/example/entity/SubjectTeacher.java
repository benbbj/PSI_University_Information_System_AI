package com.example.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "SubjectTeacher")
public class SubjectTeacher {

    @EmbeddedId
    private SubjectTeacherId id;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("subjectId")
    @JoinColumn(name = "subject_id", nullable = false)
    private Subject subject;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("teacherId")
    @JoinColumn(name = "teacher_id", nullable = false)
    private Teacher teacher;

    @ManyToOne(fetch = FetchType.LAZY)
    @MapsId("periodId")
    @JoinColumn(name = "period_id")
    private Period period;

    @Column(nullable = false)
    private String role; // 'leader', 'lecturer', 'tutor'

    // Constructors
    public SubjectTeacher() {}

    public SubjectTeacher(Subject subject, Teacher teacher, String role) {
        this.id = new SubjectTeacherId(subject.getSubjectId(), teacher.getTeacherId(), null);
        this.subject = subject;
        this.teacher = teacher;
        this.role = role;
    }

    public SubjectTeacher(Subject subject, Teacher teacher, String role, Period period) {
        this.id = new SubjectTeacherId(subject.getSubjectId(), teacher.getTeacherId(), period != null ? period.getPeriodId() : null);
        this.subject = subject;
        this.teacher = teacher;
        this.role = role;
        this.period = period;
    }

    // Getters & Setters
    public SubjectTeacherId getId() { return id; }
    public void setId(SubjectTeacherId id) { this.id = id; }

    public Subject getSubject() { return subject; }
    public void setSubject(Subject subject) { this.subject = subject; }

    public Teacher getTeacher() { return teacher; }
    public void setTeacher(Teacher teacher) { this.teacher = teacher; }

    public String getRole() { return role; }
    public void setRole(String role) { this.role = role; }

    public Period getPeriod() { return period; }
    public void setPeriod(Period period) { this.period = period; }
}
