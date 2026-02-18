package com.example.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "ScheduleUnitStudentGroup")
public class ScheduleUnitStudentGroup {

    @EmbeddedId
    private ScheduleUnitStudentGroupId id;

    @ManyToOne
    @MapsId("scheduleUnitId")
    @JoinColumn(name = "schedule_unit_id")
    private ScheduleUnit scheduleUnit;

    @ManyToOne
    @MapsId("groupId")
    @JoinColumn(name = "group_id")
    private StudentGroup group;

    // Constructors
    public ScheduleUnitStudentGroup() {}

    public ScheduleUnitStudentGroup(ScheduleUnit scheduleUnit, StudentGroup group) {
        this.scheduleUnit = scheduleUnit;
        this.group = group;
        this.id = new ScheduleUnitStudentGroupId(scheduleUnit.getScheduleUnitId(), group.getGroupId());
    }

    // Getters and Setters
    public ScheduleUnitStudentGroupId getId() {
        return id;
    }

    public void setId(ScheduleUnitStudentGroupId id) {
        this.id = id;
    }

    public ScheduleUnit getScheduleUnit() {
        return scheduleUnit;
    }

    public void setScheduleUnit(ScheduleUnit scheduleUnit) {
        this.scheduleUnit = scheduleUnit;
    }

    public StudentGroup getGroup() {
        return group;
    }

    public void setGroup(StudentGroup group) {
        this.group = group;
    }
}
