package com.example.repository;

import com.example.entity.ScheduleUnit;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;
import java.util.List;

@Repository
public interface ScheduleUnitRepository extends JpaRepository<ScheduleUnit, UUID> {
    List<ScheduleUnit> findBySubject_SubjectId(UUID subjectId);
    List<ScheduleUnit> findByTeacher_TeacherId(UUID teacherId);
    List<ScheduleUnit> findByTeacher_TeacherIdAndPeriod_PeriodId(UUID teacherId, UUID periodId);
    List<ScheduleUnit> findByRoom_RoomId(UUID roomId);
    List<ScheduleUnit> findByRoom_RoomIdAndPeriod_PeriodId(UUID roomId, UUID periodId);
    List<ScheduleUnit> findByDayOfWeek(String dayOfWeek);
}
