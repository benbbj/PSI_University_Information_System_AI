import React, { useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./ScheduleBody.module.css";
import type { Course, ScheduleUnit } from "../types/Subject";

// minimal period shape accepted by this component — keep lightweight to avoid extra imports
type PeriodHint = {
  periodId?: string | null;
  name?: string;
  isActive?: boolean | null;
  inProgress?: boolean | null;
};

interface ScheduleProps {
  courses: Course[];
  /** when false the schedule is read-only (no navigation/enroll actions) */
  editable?: boolean;
  /** optional period metadata hint; when provided the component enforces that the period must be both active and inProgress to allow edits */
  period?: PeriodHint | null;
}

export const ScheduleBody: React.FC<ScheduleProps> = ({ courses, editable = true, period = null }) => {
  const navigate = useNavigate();

  const days: ScheduleUnit["day"][] = [
    "Monday",
    "Tuesday",
    "Wednesday",
    "Thursday",
    "Friday",
  ];

  const periods = [
    { start: "07:30", end: "09:00" },
    { start: "09:10", end: "10:50" },
    { start: "11:00", end: "12:30" },
    { start: "12:40", end: "14:10" },
    { start: "14:20", end: "15:50" },
    { start: "16:00", end: "17:30" },
    { start: "17:40", end: "19:10" },
  ];

  const [hovered, setHovered] = useState<ScheduleUnit | null>(null);
  const [hoverCourse, setHoverCourse] = useState<Course | null>(null);
  const [hoverPos, setHoverPos] = useState<{ top: number; left: number }>({
    top: 0,
    left: 0,
  });

  const handleMouseEnter = (
    course: Course,
    unit: ScheduleUnit,
    e: React.MouseEvent<HTMLDivElement>
  ) => {
    const rect = e.currentTarget.getBoundingClientRect();
    setHoverPos({ top: rect.top, left: rect.right + 12 });
    setHovered(unit);
    setHoverCourse(course);
  };

  const handleMouseLeave = () => {
    setHovered(null);
    setHoverCourse(null);
  };

  const getClassForPeriod = (
    day: ScheduleUnit["day"],
    period: { start: string; end: string }
  ): { course: Course; unit: ScheduleUnit } | null => {
    for (const course of courses) {
      if (course.scheduleUnits) {
        for (const unit of course.scheduleUnits) {
          // Historically we hid schedule units unless student's enrollment was explicitly approved.
          // For teacher/course schedule display we should show units that belong to the active period
          // or match the provided `period` hint. Consider unitApproved true if any of the following:
          // - explicit `unitApproved` flag is true
          // - unit has a `period` object that is currently inProgress
          // - unit has a `period` that matches the provided `period` prop
          const raw: any = unit as any;
          // Debugging: log unit and computed approval flags
          // (leave console.debug so it only appears in devtools when verbose)
          console.debug('ScheduleBody: evaluating unit', { unit: raw, periodProp: period });
          const unitApprovedFlag = raw.unitApproved === true || raw.unit_approved === true;
          // Normalize period id fields from backend (could be `periodId`, `period_id` or `id`)
          const unitPeriodId = raw.period && (raw.period.periodId || raw.period.period_id || raw.period.id);
          const propPeriodId = period && ((period as any).periodId || (period as any).period_id || (period as any).id);
          const unitPeriodMatch = raw.period && period && unitPeriodId && propPeriodId && (String(unitPeriodId) === String(propPeriodId));
          const unitPeriodInProgress = raw.period && (raw.period.inProgress === true || raw.period.in_progress === true);
          const unitApp = unitApprovedFlag || unitPeriodMatch || unitPeriodInProgress;
          console.debug('ScheduleBody: unit flags', { unitApprovedFlag, unitPeriodMatch, unitPeriodInProgress, unitApp });
          if (!unitApp) continue;
          // Only render a unit in the slot where its START time falls.
          // Previously we showed a unit in every slot it overlapped which caused
          // long units to appear duplicated across adjacent time cells.
          const startsInSlot = unit.day === day && unit.start >= period.start && unit.start < period.end;
          if (startsInSlot) {
            return { course, unit };
          }
        }
      }
    }
    return null;
  };

  // compute effective editability: input `editable` AND (if period provided) period must be active && inProgress
  const periodRequiresActivation = period != null;
  const periodIsActive = !!(period && period.isActive);
  const periodInProgress = !!(period && period.inProgress);
  const effectiveEditable = editable && (!periodRequiresActivation || (periodIsActive && periodInProgress));

  const inactiveReason = periodRequiresActivation && (!periodInProgress || !periodIsActive)
    ? (!periodInProgress ? 'Obdobie ešte nie je v priebehu.' : !periodIsActive ? 'Obdobie čaká na aktiváciu administráciou.' : '')
    : '';

  return (
    <div className={styles.container}>

      <div className={styles.scheduleGrid}>
        {/* Header row */}
        <div className={`${styles.row} ${styles.headerRow}`}>
          <div className={styles.dayCell}></div>
          {periods.map((p, i) => (
            <div key={i} className={styles.timeCell}>
              {p.start} – {p.end}
            </div>
          ))}
        </div>

        {/* Rows per day */}
        {days.map((day) => (
          <div key={day} className={styles.row}>
            <div className={styles.dayCell}>{day}</div>
            {periods.map((p, i) => {
              const match = getClassForPeriod(day, p);
              if (!match) return <div key={i} className={styles.slotCell}></div>;

              const { course, unit } = match;
              return (
                <div key={i} className={styles.slotCell}>
                      <div
                        className={styles.classCard}
                        onMouseEnter={(e) => handleMouseEnter(course, unit, e)}
                        onMouseLeave={handleMouseLeave}
                        onClick={() => effectiveEditable && navigate(`/subject/${course.id}`)}
                        role={effectiveEditable ? undefined : "button"}
                        aria-disabled={!effectiveEditable}
                        style={{ cursor: effectiveEditable ? "pointer" : "default" }}
                      >
                    <div className={styles.className}>{course.name}</div>
                    <div className={styles.classTime}>
                      {unit.start} – {unit.end}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ))}
      </div>

      {!editable && (
        <div className={styles.readOnlyBanner}>
          Zápis nie je aktívny pre túto obdobie — zobrazenie len na čítanie
        </div>
      )}

      {/* Tooltip */}
      {hovered && hoverCourse && (
        <div
          className={styles.tooltipFixed}
          style={{ top: hoverPos.top, left: hoverPos.left }}
        >
          <h4 className={styles.tooltipTitle}>{hoverCourse.name}</h4>
          {hovered.location && (
            <p>
              <strong>📍 Miestnosť:</strong> {hovered.location}
            </p>
          )}
          {hovered.lecturer && (
            <p>
              <strong>👨‍🏫 Vyučujúci:</strong> {hovered.lecturer}
            </p>
          )}
          {hovered.type && (
            <p>
              <strong>📚 Typ:</strong> {hovered.type}
            </p>
          )}
          <p>
            <strong>🕒 Čas:</strong> {hovered.start} – {hovered.end}
          </p>
          {hovered.groups && hovered.groups.length > 0 && (
            <p>
              <strong>👥 Skupiny:</strong>{" "}
              {hovered.groups.map((g) => g.name).join(", ")}
            </p>
          )}
        </div>
      )}

      {/* Period activation notice when a period was provided but it's not ready for edits */}
      {periodRequiresActivation && !effectiveEditable && (
        <div className={styles.readOnlyBanner}>
          {inactiveReason} Zobrazenie je len na čítanie.
        </div>
      )}
    </div>
  );
};
