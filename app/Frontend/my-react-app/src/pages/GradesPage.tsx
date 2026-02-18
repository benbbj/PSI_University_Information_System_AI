import { Header } from "../components/Header";
import "../styles/LoginPage.css";
import { GradesBody } from "../components/GradesBody";
import type { GradeRecord } from "../types/Subject";
import { useEffect, useState } from "react";

interface EnrollmentPeriod {
  periodId: string;
  name: string;
  enrollmentType: "subject" | "schedule_unit" | "year";
  academicYear: string;
  semester: "Winter" | "Summer";
  yearOfStudy: number | null;
  startDate: string;
  endDate: string;
  isActive: boolean;
}

export const GradesPage = () => {
  const [grades, setGrades] = useState<GradeRecord[]>([]);
  const [periods, setPeriods] = useState<EnrollmentPeriod[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<EnrollmentPeriod | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const authFetch = async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem("token");
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    };

    const response = await fetch(url, { ...options, headers, credentials: "include" });
    if (!response.ok) {
      const msg = `HTTP ${response.status}: ${response.statusText}`;
      throw new Error(msg);
    }
    return response.json();
  };

  // Fetch available enrollment periods (subject-type) and initial grades
  useEffect(() => {
    const fetchPeriodsAndGrades = async () => {
      try {
        setLoading(true);

        // Fetch legacy Period rows (DB schema uses `Period` table). Use the public Period controller.
        const allPeriods: any[] = await authFetch("http://localhost:8080/api/periods");

        // Map backend Period -> EnrollmentPeriod-like shape used by the UI
        const mapped = (allPeriods || []).map((p: any) => ({
          periodId: p.periodId || p.period_id || p.id || null,
          name: p.name || `${p.academicYear} ${p.semester}`,
          academicYear: p.academicYear || p.academic_year || "",
          semester: p.semester || "Winter",
          enrollmentType: "subject" as "subject",
          yearOfStudy: null,
          startDate: p.startDate || p.start_date || null,
          endDate: p.endDate || p.end_date || null,
          isActive: p.inProgress || p.in_progress || false,
        }));

        const subjectPeriods = mapped.sort((a: any, b: any) => {
          // sort descending by academicYear then Winter before Summer
          if (a.academicYear !== b.academicYear) return (b.academicYear || "").localeCompare(a.academicYear || "");
          if (a.semester === b.semester) return 0;
          return a.semester === "Winter" ? -1 : 1;
        });

        setPeriods(subjectPeriods);
        console.log("Fetched legacy Periods:", subjectPeriods.length, subjectPeriods.map((p:any)=>({periodId:p.periodId, academicYear:p.academicYear, semester:p.semester, isActive:p.isActive}))); 

        // Prefer an active period; otherwise first in list
        const initial = subjectPeriods.find((p) => p.isActive) || subjectPeriods[0] || null;
        setSelectedPeriod(initial);

        // Fetch grades scoped to the selected period only (do not show placeholders)
        try {
          if (initial && initial.periodId) {
            await fetchGradesForPeriod(initial.periodId, initial);
          } else {
            // No initial period available: fetch unscoped grades (backend will attempt to pick a default)
            const raw = await authFetch("http://localhost:8080/api/students/me/grades");
            setGrades(mapBackendGradesToUi(raw, null));
          }
        } catch (errInner: any) {
          console.warn("Failed to load grades for initial period:", errInner);
          try {
            const raw = await authFetch("http://localhost:8080/api/students/me/grades");
            setGrades(mapBackendGradesToUi(raw, null));
          } catch (finalErr) {
            console.error("Failed to fetch grades after fallback:", finalErr);
          }
        }
      } catch (err: any) {
        console.error("Failed to load grades or periods:", err);
        setError(err.message || "Nepodarilo sa načítať známky");
      } finally {
        setLoading(false);
      }
    };

    fetchPeriodsAndGrades();
  }, []);

  const fetchGradesForPeriod = async (periodId: string, period: EnrollmentPeriod | null) => {
    try {
      setLoading(true);
      const url = `http://localhost:8080/api/students/me/grades${periodId ? `?periodId=${periodId}` : ""}`;
      let raw: any[] = await authFetch(url);
      console.log("Raw grades from API (period fetch):", raw);

      // If backend returned no grades for the selected period, try a fallback fetch
      // If a period was requested, ensure we only keep grades that belong to that period.
      if (period && period.periodId) {
        // Defensive: filter raw results by grade.period.periodId (some endpoints may return unscoped rows)
        raw = (raw || []).filter((g: any) => g && g.period && (g.period.periodId === period.periodId || g.period.period_id === period.periodId));
        // If no grades for the selected period, set empty list (do NOT fallback to unscoped grades)
        if (!raw || raw.length === 0) {
          setGrades([]);
          return;
        }
      }

      // Replace the grades list with grades returned for the selected period (or unscoped if no period provided)
      setGrades(mapBackendGradesToUi(raw, period));
    } catch (err: any) {
      console.error("Failed to fetch grades for period", err);
      setError(err.message || "Nepodarilo sa načítať známky pre obdobie");
    } finally {
      setLoading(false);
    }
  };

  const mapBackendGradesToUi = (raw: any[], period: EnrollmentPeriod | null): GradeRecord[] => {
    return (raw || []).map((g: any) => {
      const subject = g.subject || {};
      const student = g.student || {};

      // Robust subject id detection: backend may return nested subject object or subjectId directly
      const subjectId =
        (subject && (subject.subjectId || subject.id || subject.subject_id)) || g.subjectId || g.subject_id || "";

      // Points: accept both camelCase and snake_case variants
      const zapocetPoints = g.zapocetPoints ?? g.zapocet_points ?? g.zapocet ?? null;
      const examPoints = g.examPoints ?? g.exam_points ?? g.skuska ?? g.exam ?? null;
      const finalPoints = g.finalPoints ?? g.final_points ?? g.total ?? null;

      const rec: GradeRecord = {
        id: g.gradeId || g.id || Math.random().toString(36).slice(2),
        student: {
          studentId: student.studentId || student.id || student.student_id || "",
          name: student.name || "",
          email: (student.email as string) || "",
          studentNumber: student.studentNumber || student.student_number || "",
        } as any,
        course: {
          id: subjectId,
          name: subject.name || subject.title || g.subjectName || g.subject_name || "",
          code: subject.code || "",
          credits: subject.credits ?? g.credits ?? 0,
          faculty: (subject.faculty && subject.faculty.name) || subject.faculty || "",
          odbor: "",
          type: "",
          year: period ? Number(period.academicYear?.split("/")?.[0]) || 0 : (subject.year || 0),
          semester: period ? period.semester : (subject.semester || "Winter"),
          selected: false,
          veduci: null,
          lecturers: [],
          tutors: [],
          scheduleUnits: [],
          evaluationType: subject.evaluationType || "",
          zapocetPercent: subject.zapocetPercent ?? "40%",
          examPercent: subject.examPercent ?? "60%",
        } as any,
        // Preserve null when backend has no points (do not coerce to 0)
        zapocet: zapocetPoints !== undefined ? zapocetPoints : null,
        zapocetMax: subject.zapocetMax ?? 40,
        skuska: examPoints !== undefined ? examPoints : null,
        skuskaMax: subject.skuskaMax ?? subject.examMax ?? 60,
        total: finalPoints ?? null,
        grade: g.finalGrade ?? g.final_grade ?? null,
        credits: subject.credits ?? g.credits ?? undefined,
        year: period ? period.academicYear : (g.academicYear || "unknown"),
        semester: period ? period.semester : (g.semester || "Winter"),
        // Try multiple date fields
        dateRecorded: g.updatedAt ?? g.updated_at ?? g.finalGradeDate ?? g.final_grade_date ?? g.createdAt ?? g.created_at ?? undefined,
      };

      return rec;
    });
  };

  // (mergeGrades removed) Grades are now replaced per-period; merging is no longer used.

  if (loading) {
    return (
      <div className="pageWrapper">
        <Header />
        <div style={{ padding: 20 }}>Načítavam známky...</div>
      </div>
    );
  }

  return (
    <div className="pageWrapper">
      <Header />

      <div style={{
        padding: 16,
        maxWidth: 1100,
        margin: "16px auto",
        background: "#fff",
        borderRadius: 8,
        boxShadow: "0 2px 6px rgba(0,0,0,0.08)",
      }}>

        <div style={{ display: "flex", alignItems: "center", justifyContent: "space-between", gap: 12, marginBottom: 12 }}>
          <h2 style={{ margin: 0 }}>📊 Známky</h2>

          {/* Period selector */}
          <div>
          <label style={{ marginRight: 8 }}>Obdobie:</label>
          <select
            value={selectedPeriod?.periodId ?? ""}
            onChange={async (e) => {
              const pid = e.target.value;
              const p = periods.find((x) => x.periodId === pid) || null;
              setSelectedPeriod(p);
              await fetchGradesForPeriod(pid, p);
            }}
          >
            {periods.length === 0 && <option value="">(Žiadne dostupné obdobia)</option>}
            {/* Only render options for periods that have a backend `periodId` to avoid undefined keys/values */}
            {periods.filter(p => p.periodId).length === 0 && (
              <option value="">(Žiadne dostupné obdobia s id)</option>
            )}
            {periods.filter(p => p.periodId).map((p) => (
              <option key={p.periodId || `${p.academicYear}||${p.semester}`} value={p.periodId}>
                {p.academicYear} — {p.semester} {p.isActive ? "(aktívne)" : ""}
              </option>
            ))}
          </select>
        </div>
        </div>

        {error && <div style={{ color: "red" }}>{error}</div>}

        <GradesBody
          data={grades}
          selectedPeriod={selectedPeriod ? `${selectedPeriod.academicYear}||${selectedPeriod.semester}` : undefined}
        />
      </div>
    </div>
  );
};
