import { Header } from "../components/Header";
import "../styles/LoginPage.css";
import { ScheduleBody } from "../components/ScheduleBody";
import type { Course } from "../types/Subject";
import { useEffect, useState } from "react";

export const SchedulePage: React.FC = () => {
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);

  const authFetch = async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem("token");
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    };

    const response = await fetch(url, { ...options, headers, credentials: "include" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return response.json();
  };

  useEffect(() => {
    const fetchForInProgressPeriod = async () => {
      try {
        setLoading(true);
        // Fetch active periods and prefer inProgress
        const periods: any[] = await authFetch("http://localhost:8080/student/schedule-enrollment/active-periods");
        const inProg = periods.find((p: any) => p.inProgress === true || p.in_progress === true);
        const active = periods.find((p: any) => p.isActive === true);
        const chosen = inProg || active || periods[0];
        if (!chosen) {
          setCourses([]);
          return;
        }

        // Fetch available units for that period — API marks which units are enrolled
        const units: any[] = await authFetch(
          `http://localhost:8080/student/schedule-enrollment/period/${chosen.periodId}/units`
        );

        // Filter only units where the student is enrolled and the student's schedule enrollment for this unit was admin-approved (unit-level approval)
        const enrolledUnits = (units || []).filter((u) => (
          (u.isEnrolled === true || u.is_enrolled === true) && (u.unitApproved === true || u.unit_approved === true)
        ));

        // Group by subject to build Course objects
        const grouped: Record<string, Course> = {};
        for (const it of enrolledUnits) {
          const key = it.subjectCode || it.subjectName || "unknown";
          if (!grouped[key]) {
            grouped[key] = {
              subjectId: key,
              id: key,
              program: { programId: "", name: "" } as any,
              faculty: { facultyId: "", name: "" } as any,
              name: it.subjectName || key,
              credits: 0,
              year: 0,
              semester: "Winter",
              code: it.subjectCode || "",
              selected: true,
              scheduleUnits: [],
            } as Course;
          }

          const startMatch = (it.startTime || "").match(/(\d{2}:\d{2})/);
          const endMatch = (it.endTime || "").match(/(\d{2}:\d{2})/);
          const start = startMatch ? startMatch[1] : (it.startTime || "");
          const end = endMatch ? endMatch[1] : (it.endTime || "");

          const unit = {
            id: it.scheduleUnitId,
            course_id: key,
            day: it.dayOfWeek,
            start,
            end,
            location: it.roomName || "",
            lecturer: it.teacherName || "",
            type: it.type || "",
            groups: [],
            selected: true,
            subjectApproved: it.subjectApproved || it.subject_approved || false,
            unitApproved: it.unitApproved || it.unit_approved || false,
          } as any;

          grouped[key].scheduleUnits = grouped[key].scheduleUnits || [];
          grouped[key].scheduleUnits.push(unit);
        }

        setCourses(Object.values(grouped));
      } catch (err) {
        console.error("Failed to load schedule for in-progress period:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchForInProgressPeriod();
  }, []);

  return (
    <div className="pageWrapper">
      <Header />
      <ScheduleBody courses={courses} />
    </div>
  );
};
