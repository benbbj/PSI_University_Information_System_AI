import { useEffect, useState } from "react";
import styles from "./RegPageBody.module.css";
import { StudyTab } from "./StudyTab";
import { SubjectsTab } from "./SubjectsTab";
import { ScheduleTab } from "./ScheduleTab";
import type { EnrollmentPeriod, StudentInfo } from "../types/enrollment";

export const RegPageBody = () => {
  const [activeTab, setActiveTab] = useState<"study" | "subjects" | "schedule">("study");

  const [activePeriods, setActivePeriods] = useState<EnrollmentPeriod[]>([]);
  const [studentInfo, setStudentInfo] = useState<StudentInfo | null>(null);
  const [loading, setLoading] = useState(true);

  // Fetch active enrollment periods and current user once and derive per-tab periods
  useEffect(() => {
    const authFetch = async (url: string, options: RequestInit = {}) => {
      const token = localStorage.getItem("token");
      const headers = {
        "Content-Type": "application/json",
        ...(token ? { Authorization: `Bearer ${token}` } : {}),
        ...options.headers,
      };

      const response = await fetch(url, { ...options, headers, credentials: "include" });
      if (!response.ok) {
        const err = await response.json().catch(() => ({ error: response.statusText }));
        throw new Error(err.error || `HTTP ${response.status}`);
      }
      return response.json();
    };

    const load = async () => {
      try {
        setLoading(true);
        const [periods, me] = await Promise.all([
          authFetch("http://localhost:8080/admin/enrollment-periods/active"),
          authFetch("http://localhost:8080/auth/me"),
        ]);

        // Debug: show raw response for troubleshooting
        console.log("raw active enrollments response:", periods);
        // Normalize period objects: ensure `periodId` exists (some APIs return `id` or `period_id`, or nested under `period`)
        const cleanId = (v: any) => {
          if (!v) return undefined;
          if (typeof v !== "string") return String(v);
          const trimmed = v.trim();
          if (!trimmed) return undefined;
          if (trimmed.toLowerCase() === "null" || trimmed.toLowerCase() === "undefined") return undefined;
          return trimmed;
        };

        const toBool = (v: any) => {
          if (v === null || v === undefined) return false;
          if (typeof v === 'boolean') return v;
          if (typeof v === 'number') return v !== 0;
          if (typeof v === 'string') return ['true','1','yes'].includes(v.toLowerCase());
          return false;
        };

        const normalized = (periods || []).map((p: any) => {
          // prefer nested Period fields when available
          const nested = p && p.period ? p.period : null;
          return {
            // keep enrollment-level props for backwards-compat
            ...p,
            periodId: cleanId((nested && (nested.periodId || nested.period_id)) || p.periodId || p.id || p.period_id),
            name: nested?.name || p.name,
            academicYear: nested?.academicYear || p.academicYear || (nested?.academic_year),
            semester: nested?.semester || p.semester || (nested?.semester),
            startDate: nested?.startDate || p.startDate || nested?.start_date || p.start_date,
            endDate: nested?.endDate || p.endDate || nested?.end_date || p.end_date,
            // coerce active/inProgress into booleans (backend may send "true"/"false" strings)
            inProgress: toBool(nested?.inProgress ?? nested?.in_progress ?? p.inProgress ?? p.in_progress ?? false),
            yearOfStudy: p.yearOfStudy ?? p.year_of_study ?? nested?.yearOfStudy ?? nested?.year_of_study ?? null,
            program: p.program ?? nested?.program ?? null,
            isActive: toBool(p.isActive ?? p.is_active ?? p.active ?? false),
          };
        }).filter((p: any) => !!p.periodId); // drop periods lacking an id or with 'null' strings
        console.log("active enrollment periods (normalized):", normalized);
        setActivePeriods(normalized);

        // normalize student info
        const info: StudentInfo = {
          studentId: me?.student?.studentId || me?.id || null,
          programId: me?.student?.program?.programId || me?.student?.programId || null,
          currentYearOfStudy: me?.student?.currentYearOfStudy || me?.student?.yearOfStudy || null,
          facultyId: me?.student?.facultyId || null,
        };
        setStudentInfo(info);
      } catch (e) {
        console.error("Failed to load active periods or user:", e);
      } finally {
        setLoading(false);
      }
    };

    load();
  }, []);

  // Helper to pick appropriate active period per enrollmentType (same logic as used inside render)
  const pickPeriod = (key: string) => {
    const candidates = activePeriods.filter((p) => ((p.enrollmentType || "") as string).toString().toLowerCase().includes(key));
    if (!candidates || candidates.length === 0) return null;
    const active = candidates.find((c: any) => c.isActive === true);
    const inProg = candidates.find((c: any) => c.inProgress === true);
    if (key === "schedule") {
      const activeInProg = candidates.find((c: any) => (c.isActive === true) && (c.inProgress === true));
      const chosen = activeInProg || active || inProg || candidates[0] || null;
      return chosen;
    }
    const chosen = active || inProg || candidates[0] || null;
    return chosen;
  };

  // precompute chosen periods so we can show badges on tabs
  const yearPeriod = pickPeriod("year");
  const subjectPeriod = pickPeriod("subject");
  const schedulePeriod = pickPeriod("schedule");

  return (
    <div className={styles.container}>
      <div className={styles.panel}>
        <h2>🧾 Študentský zápis</h2>
        <p className={styles.subtitle}>
          Kompletný systém pre zápis na štúdium, predmety a rozvrh.
        </p>

        <div className={styles.tabBar}>
          <button
            onClick={() => setActiveTab("study")}
            className={`${styles.tab} ${activeTab === "study" ? styles.activeTab : ""}`}
          >
            Zápis na štúdium
            {yearPeriod ? (
              <span className={`${styles.badge} ${yearPeriod.isActive ? styles.badgeActive : styles.badgeInactive}`}>
                {yearPeriod.isActive ? 'Zápis aktívny' : 'Zápis neaktívny'}
              </span>
            ) : null}
          </button>
          <button
            onClick={() => setActiveTab("subjects")}
            className={`${styles.tab} ${activeTab === "subjects" ? styles.activeTab : ""}`}
          >
            Zápis predmetov
            {subjectPeriod ? (
              <span className={`${styles.badge} ${subjectPeriod.isActive ? styles.badgeActive : styles.badgeInactive}`}>
                {subjectPeriod.isActive ? 'Zápis aktívny' : 'Zápis neaktívny'}
              </span>
            ) : null}
          </button>
          <button
            onClick={() => setActiveTab("schedule")}
            className={`${styles.tab} ${activeTab === "schedule" ? styles.activeTab : ""}`}
          >
            Zápis do rozvrhu
            {schedulePeriod ? (
              <span className={`${styles.badge} ${schedulePeriod.isActive ? styles.badgeActive : styles.badgeInactive}`}>
                {schedulePeriod.isActive ? 'Zápis aktívny' : 'Zápis neaktívny'}
              </span>
            ) : null}
          </button>
        </div>

        <div className={styles.tabContent}>
          {loading ? (
            <div className={styles.card} style={{padding:20}}>Načítavam...</div>
          ) : (
            (() => {
              // pick appropriate active period per enrollmentType
              const pickPeriod = (key: string) => {
                const candidates = activePeriods.filter((p) => ((p.enrollmentType || "") as string).toString().toLowerCase().includes(key));
                if (!candidates || candidates.length === 0) return null;
                // Prefer explicitly active enrollments first, then fall back to period inProgress, then first candidate
                const active = candidates.find((c: any) => c.isActive === true);
                const inProg = candidates.find((c: any) => c.inProgress === true);
                // For schedule selection we prefer an enrollment that is active and period inProgress
                if (key === "schedule") {
                  const activeInProg = candidates.find((c: any) => c.isActive === true && c.inProgress === true);
                  const chosen = activeInProg || active || inProg || candidates[0] || null;
                  console.log(`pickPeriod(${key}) -> chosen:`, chosen);
                  return chosen;
                }
                const chosen = active || inProg || candidates[0] || null;
                console.log(`pickPeriod(${key}) -> chosen:`, chosen);
                return chosen;
              };

              const yearPeriod = pickPeriod("year");
              const subjectPeriod = pickPeriod("subject");
              const schedulePeriod = pickPeriod("schedule");

              return (
                <>
                  {activeTab === "study" && <StudyTab activePeriod={yearPeriod} studentInfo={studentInfo} />}
                  {activeTab === "subjects" && <SubjectsTab activePeriod={subjectPeriod} studentInfo={studentInfo} />}
                  {activeTab === "schedule" && <ScheduleTab activePeriod={schedulePeriod} studentInfo={studentInfo} />}
                </>
              );
            })()
          )}
        </div>
      </div>
    </div>
  );
};
