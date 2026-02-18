package com.example.entity;

import jakarta.persistence.Column;
import jakarta.persistence.Embeddable;
import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

@Embeddable
public class ScheduleUnitStudentGroupId implements Serializable {
    private static final long serialVersionUID = 1L;
    
    @Column(name = "schedule_unit_id")
    private UUID scheduleUnitId;

    @Column(name = "group_id")
    private UUID groupId;

    public ScheduleUnitStudentGroupId() {}

    public ScheduleUnitStudentGroupId(UUID scheduleUnitId, UUID groupId) {
        this.scheduleUnitId = scheduleUnitId;
        this.groupId = groupId;
    }

    public UUID getScheduleUnitId() {
        return scheduleUnitId;
    }

    public void setScheduleUnitId(UUID scheduleUnitId) {
        this.scheduleUnitId = scheduleUnitId;
    }

    public UUID getGroupId() {
        return groupId;
    }

    public void setGroupId(UUID groupId) {
        this.groupId = groupId;
    }

    @Override
    public boolean equals(Object o) {
        if (this == o) return true;
        if (!(o instanceof ScheduleUnitStudentGroupId)) return false;
        ScheduleUnitStudentGroupId that = (ScheduleUnitStudentGroupId) o;
        return Objects.equals(scheduleUnitId, that.scheduleUnitId) && Objects.equals(groupId, that.groupId);
    }

    @Override
    public int hashCode() {
        return Objects.hash(scheduleUnitId, groupId);
    }
}
