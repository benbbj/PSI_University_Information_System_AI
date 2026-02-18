import { Header } from "../components/Header";
import "../styles/LoginPage.css";
import { ScheduleBody } from "../components/ScheduleBody";
import LoadingModal from "../components/LoadingModal";
import styles from "./CourseAndSchedulePage.module.css";
import type { Course } from "../types/Subject";
import { useEffect, useState } from "react";
import { useAuth } from "../AuthContextx";
import { useNavigate } from "react-router-dom";

interface ScheduleUnit {
  scheduleUnitId: string;
  subject: {
    subjectId: string;
    name: string;
    code: string;
    credits: number;
    evaluationType: string;
    zapocetPercent: string;
    examPercent: string;
    faculty: {
      name: string;
    };
    program: {
      name: string;
      typeOfStudy: string;
    };
  };
  room: {
    name: string;
  } | null;
  teacher: {
    teacherId: string;
    name: string;
  };
  startTime: string;
  endTime: string;
  dayOfWeek: string;
  type: string;
  notes?: string | null;
  // optional backend period object and approval flags
  period?: { periodId?: string; name?: string; academicYear?: string; semester?: string; inProgress?: boolean } | null;
  unitApproved?: boolean;
}

export const CoursesAndSchedulePage: React.FC = () => {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [courses, setCourses] = useState<Course[]>([]);
  const [loading, setLoading] = useState(true);
  // Active period id (used to scope schedule units and final exam terms)
  const [activePeriodId, setActivePeriodId] = useState<string | null>(null);
  const [activePeriodHint, setActivePeriodHint] = useState<{ periodId?: string; inProgress?: boolean; isActive?: boolean } | null>(null);
  const [periodsList, setPeriodsList] = useState<any[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<any | null>(null);

  useEffect(() => {
    if (user?.teacherId && selectedPeriod != null) {
      fetchTeacherData(user.teacherId, selectedPeriod?.periodId);
    } else if (user && !user.teacherId) {
      // User is loaded but no teacherId
      console.error('No teacherId found for user:', user);
      setLoading(false);
    }
  }, [user]);

  // When selectedPeriod changes, refetch teacher data
  useEffect(() => {
    if (user?.teacherId && selectedPeriod != null) {
      fetchTeacherData(user.teacherId, selectedPeriod?.periodId);
    }
  }, [selectedPeriod, user]);

  const fetchTeacherData = async (teacherId: string, periodIdParam?: string | null) => {
    try {
      const token = localStorage.getItem('token');

      console.log('Fetching subjects and schedule units for teacher:', teacherId);

      // Fetch active period first so we can scope schedule units and exam terms
      let activePid: string | null = periodIdParam ?? activePeriodId;
      const periodMeta = periodsList.find((p) => (p.periodId || p.period_id) === activePid) || null;
      if (periodMeta) {
        setActivePeriodHint({ periodId: periodMeta.periodId || periodMeta.period_id, inProgress: !!(periodMeta.inProgress || periodMeta.in_progress), isActive: !!(periodMeta.isActive || periodMeta.inProgress || periodMeta.in_progress) });
        setActivePeriodId(periodMeta.periodId || periodMeta.period_id || null);
      } else if (periodIdParam) {
        setActivePeriodId(periodIdParam);
        setActivePeriodHint({ periodId: periodIdParam, inProgress: false, isActive: false });
      }

      const periodQuery = activePid ? `?periodId=${activePid}` : '';

      // Fetch subjects for the teacher WITHOUT period scoping so we can divide them client-side by semester
      const subjectsPromise = fetch(`http://localhost:8080/admin/teacher/dashboard/subjects/${teacherId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const schedulePromise = fetch(`http://localhost:8080/admin/schedule-units/teacher/${teacherId}${periodQuery}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      const [subjectsRes, scheduleRes] = await Promise.all([subjectsPromise, schedulePromise]);

      let mappedSubjects: Course[] = [];
      if (subjectsRes.ok) {
        const data = await subjectsRes.json();
        mappedSubjects = (data || []).map((s: any) => ({
          id: s.subjectId ?? s.subject_id ?? s.id,
          subjectId: s.subjectId ?? s.subject_id ?? s.id,
          code: s.code ?? s.subjectCode ?? '',
          name: s.name ?? s.title ?? '',
          credits: s.credits ?? s.ects ?? 0,
          faculty: { facultyId: '', name: s.faculty?.name ?? '' },
          program: { programId: '', name: '', durationYears: 3, faculty: { facultyId: '', name: '' } },
          year: s.year ?? s.academicYear ?? 2024,
          semester: (s.semester ?? s.semester_name ?? s.semesterName ?? 'Winter') as any,
          selected: true,
          veduci: null,
          lecturers: [],
          tutors: [],
          scheduleUnits: [],
          evaluationType: s.evaluationType ?? s.evaluation_type ?? s.evaluation ?? '',
          zapocetPercent: s.zapocetPercent ?? s.zapocet_percent ?? '',
          examPercent: s.examPercent ?? s.exam_percent ?? '',
        }));
      }

      let scheduleUnits: any[] = [];
      if (scheduleRes.ok) {
        scheduleUnits = await scheduleRes.json();
      }

      // Filter mappedSubjects by selectedPeriod.semester (client-side division)
      const semester = selectedPeriod?.semester ? String(selectedPeriod.semester).toLowerCase() : null;
      const filteredSubjects = semester ? mappedSubjects.filter(s => String(s.semester || '').toLowerCase() === semester) : mappedSubjects;

      // Start from filteredSubjects (authoritative for display) and attach schedule units
      const subjectMap = new Map<string, Course>();
      filteredSubjects.forEach((s) => subjectMap.set(s.subjectId, { ...s, scheduleUnits: [] }));

      scheduleUnits.forEach((unit: any) => {
        const subjectId = unit.subject?.subjectId;
        if (!subjectId) return;

        if (!subjectMap.has(subjectId)) {
          subjectMap.set(subjectId, {
            id: subjectId,
            subjectId: subjectId,
            code: unit.subject.code || 'N/A',
            name: unit.subject.name || 'Neznámy predmet',
            credits: unit.subject.credits ?? 6,
            faculty: { facultyId: '', name: unit.subject.faculty?.name || '' },
            program: { programId: '', name: unit.subject.program?.name || '', durationYears: 3, faculty: { facultyId: '', name: '' } },
            year: (unit.subject as any).year ?? 2024,
            semester: ((unit.subject as any).semester || selectedPeriod?.semester || 'Winter') as any,
            selected: true,
            veduci: null,
            lecturers: [],
            tutors: [],
            scheduleUnits: [],
            evaluationType: (unit.subject.evaluationType || 'Zápočet + Skúška') as any,
            zapocetPercent: unit.subject.zapocetPercent || '0',
            examPercent: unit.subject.examPercent || '0',
          });
        }

        const course = subjectMap.get(subjectId)!;
        const mappedUnit: any = {
          id: unit.scheduleUnitId,
          scheduleUnitId: unit.scheduleUnitId,
          course_id: subjectId,
          day: unit.dayOfWeek as any,
          start: new Date(unit.startTime).toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' }),
          end: new Date(unit.endTime).toLocaleTimeString('sk-SK', { hour: '2-digit', minute: '2-digit' }),
          period: unit.period ?? null,
          unitApproved: (unit as any).unitApproved ?? (unit as any).unit_approved ?? false,
          location: unit.room?.name || 'TBA',
          lecturer: unit.teacher?.name || '',
          type: (unit.type || 'P') as any,
          notes: unit.notes ?? null,
          groups: [],
        };

        course.scheduleUnits = course.scheduleUnits ?? [];
        course.scheduleUnits.push(mappedUnit as any);
      });

      const finalCourses = Array.from(subjectMap.values());
      console.debug('DEBUG: mappedSubjects=', mappedSubjects);
      console.debug('DEBUG: scheduleUnits count=', scheduleUnits.length);
      setCourses(finalCourses);

    } catch (error) {
      console.error('Error fetching teacher data:', error);
      setCourses([]);
    } finally {
      setLoading(false);
    }
  };

  // Fetch available periods for selector on mount
  useEffect(() => {
    const loadPeriods = async () => {
      try {
        const res = await fetch('http://localhost:8080/api/periods');
        if (!res.ok) throw new Error('Failed to load periods');
        const all: any[] = await res.json();
        const mapped = (all || []).map((p: any) => ({
          periodId: p.periodId || p.period_id || p.id || null,
          name: p.name || `${p.academicYear || p.academic_year} ${p.semester || ''}`,
          academicYear: p.academicYear || p.academic_year || '',
          semester: p.semester || p.semesterName || 'Winter',
          inProgress: !!(p.inProgress || p.in_progress),
        })).filter((x: any) => x.periodId != null);
        setPeriodsList(mapped);
        const initial = mapped.find((p: any) => p.inProgress) || mapped[0] || null;
        setSelectedPeriod(initial);
      } catch (e) {
        console.warn('Could not load periods for selector', e);
      }
    };

    loadPeriods();
  }, []);

  if (loading) {
    return (
      <div className="pageWrapper">
        <Header />
        <div className={styles.container}>
          <LoadingModal isOpen={true} message="Načítavam predmety..." />
        </div>
      </div>
    );
  }

  if (courses.length === 0) {
    return (
      <div className="pageWrapper">
        <Header />
        <div className={styles.container}>
          <h2 className={styles.heading}>📘 Moje predmety</h2>
          <p>Nemáte priradené žiadne predmety alebo rozvrh.</p>
        </div>
      </div>
    );
  }

  return (
    <div className="pageWrapper">
      <Header />
      <div className={styles.container}>
        <h2 className={styles.heading}>📘 Moje predmety</h2>

        {/* Period selector for teacher (controls which period's subjects and schedule are shown) */}
        <div style={{ marginBottom: 12, display: 'flex', gap: 8, alignItems: 'center' }}>
          <label style={{ marginRight: 8 }}>Obdobie:</label>
          <select
            value={selectedPeriod?.periodId || ''}
            onChange={(e) => {
              const p = periodsList.find((x) => x.periodId === e.target.value) || null;
              setSelectedPeriod(p);
            }}
          >
            {periodsList.length === 0 && <option value="">(Žiadne dostupné obdobia)</option>}
            {periodsList.map((p) => (
              <option key={p.periodId} value={p.periodId}>
                {p.academicYear} — {p.semester} {p.inProgress ? '(aktívne)' : ''}
              </option>
            ))}
          </select>
        </div>

        <div className={styles.subjectList}>
          {courses.map((course) => (
            <div key={course.id} className={styles.subjectCard}>
              <div className={styles.subjectHeader}>
                <h3>{course.name}</h3>
                <span className={styles.code}>{course.code}</span>
              </div>

              <p className={styles.desc}>
                {/* Example placeholder description — can be fetched dynamically */}
                Predmet zameraný na teoretické aj praktické aspekty výučby.
              </p>

              <div className={styles.info}>
                <p><strong>Kredity:</strong> {course.credits}</p>
                <p><strong>Fakulta:</strong> {course.faculty.name}</p>
                <p><strong>Typ hodnotenia:</strong> {course.evaluationType}</p>

                {/* Get data from scheduleUnits */}
                {course.scheduleUnits && course.scheduleUnits[0]?.location && (
                  <p><strong>Miestnosť:</strong> {course.scheduleUnits[0].location}</p>
                )}
                {course.lecturers && course.lecturers.length > 0 && (
                  <p><strong>Vyučujúci:</strong> {course.lecturers.map(l => l.name).join(", ")}</p>
                )}
              </div>

              <div className={styles.buttonRow}>
                <button
                  className={styles.addTermButton}
                  onClick={() => navigate(`/add-term/${course.subjectId}${selectedPeriod?.periodId ? `?periodId=${selectedPeriod?.periodId}` : ''}`)}
                >
                  ➕ Pridať termín skúšky
                </button>

                <button
                  className={styles.viewTermsButton}
                  onClick={() => navigate(`/final-terms/${course.subjectId}${selectedPeriod?.periodId ? `?periodId=${selectedPeriod?.periodId}` : ''}`)}
                >
                  📋 Zobraziť termíny skúšky
                </button>
              </div>
            </div>
          ))}
        </div>

        <div className={styles.scheduleContainer}>
          <h2 className={styles.scheduleHeading}>🗓️ Rozvrh</h2>
          <ScheduleBody courses={courses} period={activePeriodHint} />
        </div>
      </div>
    </div>
  );
};
