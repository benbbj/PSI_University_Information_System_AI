import React, { useState, useEffect, useMemo } from "react";
import { useNavigate, useParams } from "react-router-dom";
import styles from "./AdminCourseFormBody.module.css";
import type {
  Course,
  Semester,
  StudyType,
  EvaluationType,
} from "../types/Subject";
import type { Teacher } from "../types/User";
import { TeacherSelectionModal } from "./TeacherSelectionModal";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";
import ErrorModal from "./ErrorModal";

// Form-specific type with flat structure for UI
interface CourseFormData extends Omit<Course, 'subjectId' | 'faculty' | 'program'> {
  id: string; // UI identifier (not used for backend)
  faculty: string; // facultyId as string for select
  odbor: string; // programId as string for select
  type?: string; // UI-only study type field
}

// Dropdown constants
const SEMESTERS: Semester[] = ["Winter", "Summer"];
// Match backend study type codes so select values correspond to DB values
const STUDY_TYPES: StudyType[] = ["Bc", "Mgr", "PhD"];
const EVAL_TYPES: EvaluationType[] = [
  // Use DB-stored forms with proper Slovak diacritics
  "Zápočet + Skúška",
  "Klasifikovaný zápočet",
  "Len zápočet",
  "Len skúška",
];

type FacultyOption = {
  facultyId: string; // UUID
  name: string;
  abbreviation?: string | null;
};

type ProgramOption = {
  programId: string; // UUID
  name: string;
  facultyId?: string | null;
  studyType?: StudyType | string | null;
  durationYears?: number | null;
  defaultZapocetPercent?: string | null;
  defaultExamPercent?: string | null;
};

type SubjectDto = {
  subjectId: string;
  name: string;
  code?: string;
  credits: number;
  year: number;
  semester: string;
  evaluationType?: string;
  zapocetPercent?: string;
  examPercent?: string;
  program?: { programId: string } | null;
  faculty?: { facultyId: string } | null;
};

export const AdminCourseFormBody: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams(); // subject UUID when editing
  const isEditing = Boolean(id);

  const [showModal, setShowModal] =
    useState<null | "veduci" | "lecturers" | "tutors">(null);

  // --- Teachers state ---
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loadingTeachers, setLoadingTeachers] = useState(true);

  // --- Faculties state ---
  const [faculties, setFaculties] = useState<FacultyOption[]>([]);
  const [loadingFaculties, setLoadingFaculties] = useState(true);

  // --- Programs state ---
  const [programs, setPrograms] = useState<ProgramOption[]>([]);
  const [loadingPrograms, setLoadingPrograms] = useState(true);

  // --- Subject loading (editing) ---
  const [loadingSubject, setLoadingSubject] = useState<boolean>(isEditing);

  // helper: strip trailing percent and return numeric string or empty
  const stripPercent = (v?: string | null) => {
    if (v === null || v === undefined) return "";
    const s = String(v).trim();
    return s.endsWith("%") ? s.slice(0, -1) : s;
  };

  // Modal states
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Načítavam...");
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmModalData] = useState({
    title: "",
    message: "",
    onConfirm: () => {},
  });
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorModalData, setErrorModalData] = useState({
    title: "",
    message: "",
    type: "error" as "error" | "warning" | "success",
  });

  // --- Form state (CourseFormData typed) ---
  const [course, setCourse] = useState<CourseFormData>({
    id: "", // not used for backend subject id; we rely on route param `id`
    name: "",
    code: "",
    credits: 6,
    faculty: "", // will store faculty UUID
    odbor: "", // will store program UUID
    type: "",
    year: 1,
    semester: "Winter",
    selected: false,
    veduci: null,
    lecturers: [],
    tutors: [],
    scheduleUnits: [],
    evaluationType: "",
    zapocetPercent: "",
    examPercent: "",
  });

  // ===========================
  // Fetch dropdown data
  // ===========================
  useEffect(() => {
    const token = localStorage.getItem("token");

    if (!token) {
      // If no token, show an error modal to prompt re-login
      setErrorModalData({
        title: "Nie ste prihlásený",
        message: "Pre načítanie učiteľov, fakúlt a programov sa prihláste prosím.",
        type: "error",
      });
      setShowErrorModal(true);
      // Mark load flags false so UI won't be stuck
      setLoadingTeachers(false);
      setLoadingFaculties(false);
      setLoadingPrograms(false);
      return;
    }

    const fetchTeachers = async () => {
      try {
        const res = await fetch("http://localhost:8080/admin/users/teachers", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          if (res.status === 403) {
            console.warn("Teachers load forbidden (403)");
          }
          throw new Error(String(res.status));
        }
        const data = await res.json();
        const mapped = data.map((t: any) => ({
          id: t.teacherId,
          name: t.name ?? t.user?.username ?? "Neznámy učiteľ",
          faculty: t.faculty?.name ?? "Neznáma fakulta",
        }));
        setTeachers(mapped);
      } catch (e) {
        console.warn("Teachers load failed:", e);
        setTeachers([]);
      } finally {
        setLoadingTeachers(false);
      }
    };

    const fetchFaculties = async () => {
      try {
        const res = await fetch("http://localhost:8080/api/faculty", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          if (res.status === 403) console.warn("Faculties load forbidden (403)");
          throw new Error(String(res.status));
        }
        const data = await res.json();
        const mapped: FacultyOption[] = (Array.isArray(data) ? data : []).map(
          (f: any) => ({
            facultyId: f.facultyId ?? f.id,
            name: f.name,
            abbreviation: f.abbreviation ?? null,
          })
        );
        setFaculties(mapped);
      } catch (e) {
        console.warn("Faculties load failed:", e);
        setFaculties([]);
      } finally {
        setLoadingFaculties(false);
      }
    };

    const fetchPrograms = async () => {
      try {
        const res = await fetch("http://localhost:8080/admin/programs", {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) {
          if (res.status === 403) console.warn("Programs load forbidden (403)");
          throw new Error(String(res.status));
        }
        const data = await res.json();
        const mapped: ProgramOption[] = (Array.isArray(data) ? data : []).map(
          (p: any) => ({
            programId: p.programId,
            name: p.name,
            facultyId: p.faculty?.facultyId ?? p.faculty?.id ?? null,
            // backend may provide study type and duration; be defensive about field names
            studyType: p.studyType ?? p.type ?? p.studyTypeName ?? null,
            durationYears:
              p.durationYears !== undefined && p.durationYears !== null
                ? Number(p.durationYears)
                : p.duration !== undefined && p.duration !== null
                ? Number(p.duration)
                : p.years !== undefined && p.years !== null
                ? Number(p.years)
                : null,
            // optional defaults for zapocet/exam percentages (backend may expose these)
            defaultZapocetPercent: p.defaultZapocetPercent ?? p.zapocetPercent ?? p.zapocet ?? null,
            defaultExamPercent: p.defaultExamPercent ?? p.examPercent ?? p.skuska ?? null,
          })
        );
        setPrograms(mapped);
      } catch (e) {
        console.warn("Programs load failed:", e);
        setPrograms([]);
      } finally {
        setLoadingPrograms(false);
      }
    };

    fetchTeachers();
    fetchFaculties();
    fetchPrograms();
  }, []);

  // ===========================
  // Editing mode: load subject
  // ===========================
  useEffect(() => {
    if (!isEditing || !id) return;

    const token = localStorage.getItem("token");

    if (!token) {
      // No token: show error and abort loading subject
      setErrorModalData({
        title: "Nie ste prihlásený",
        message: "Pre úpravu predmetu sa prihláste prosím.",
        type: "error",
      });
      setShowErrorModal(true);
      return;
    }

    const loadSubject = async () => {
      setLoadingSubject(true);
      try {
        // Load subject details
        const res = await fetch(`http://localhost:8080/admin/subjects/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(String(res.status));
        const s: SubjectDto = await res.json();
        
        // Load assigned teachers (v2)
        const teachersRes = await fetch(`http://localhost:8080/api/v2/subjects/${id}/teachers`, {
          headers: { Authorization: `Bearer ${token}` },
        });

        let veduci = null;
        let lecturers: Teacher[] = [];
        let tutors: Teacher[] = [];

        if (teachersRes.ok) {
          const teachersData = await teachersRes.json();
          console.log("📥 Loaded teachers:", teachersData);
          veduci = teachersData.veduci || null;
          lecturers = teachersData.lecturers || [];
          tutors = teachersData.tutors || [];
        } else if (teachersRes.status === 403) {
          // Specific message for forbidden access
          console.warn("Fetching assigned teachers forbidden (403)");
          setErrorModalData({
            title: "Nedostatočné oprávnenie",
            message: "Nemáte oprávnenie zobrazovať učiteľov tohto predmetu. Skontrolujte, či máte potrebné oprávnenia.",
            type: "error",
          });
          setShowErrorModal(true);
        }
        
        setCourse((prev: CourseFormData) => ({
          ...prev,
          id: "", // UI-only
          name: s.name ?? "",
          code: s.code ?? "",
          credits: s.credits ?? 6,
          faculty: s.faculty?.facultyId ?? "",
          odbor: s.program?.programId ?? "",
          type: prev.type, // not in Subject; keep UI value
          year: s.year ?? 1,
          semester: (s.semester as Semester) ?? "Zimný",
          selected: false,
          veduci,
          lecturers,
          tutors,
          scheduleUnits: [],
          evaluationType: (s.evaluationType as EvaluationType) ?? "",
          zapocetPercent: stripPercent(s.zapocetPercent ?? (s as any).zapocet ?? ""),
          examPercent: stripPercent(s.examPercent ?? (s as any).skuska ?? ""),
        }));
      } catch (e) {
        console.error("Failed to load subject:", e);
        // Keep form empty-friendly even if subject load fails
      } finally {
        setLoadingSubject(false);
      }
    };

    loadSubject();
  }, [isEditing, id]);

  // ===========================
  // Derived: programs filtered by chosen faculty
  // ===========================
  const shownPrograms = useMemo(
    () =>
      programs.filter((p) =>
        course.faculty ? p.facultyId === course.faculty : true
      ),
    [programs, course.faculty]
  );

  // Max year based on selected program's duration (fallback to 4)
  const maxYear = useMemo(() => {
    const selected = programs.find((p) => p.programId === course.odbor);
    return selected && typeof selected.durationYears === "number"
      ? Math.max(1, selected.durationYears)
      : 4;
  }, [programs, course.odbor]);

  // ===========================
  // Handlers
  // ===========================
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    setCourse((prev) => {
      // Reset program if faculty changes
      if (name === "faculty") {
        return {
          ...prev,
          faculty: value,
          odbor:
            prev.odbor && !programs.some((p) => p.programId === prev.odbor && p.facultyId === value)
              ? ""
              : prev.odbor,
        };
      }

      // When program (odbor) changes, prefill study type and clamp year
      if (name === "odbor") {
        const sel = programs.find((p) => p.programId === value) as ProgramOption | undefined;
        const duration = sel && typeof sel.durationYears === "number" ? sel.durationYears : undefined;
        const newYear = duration ? Math.min(prev.year || 1, duration) : prev.year || 1;
        // determine zapocet/exam percents: prefer program defaults, otherwise keep previous
        const zapDefaultRaw = sel && sel.defaultZapocetPercent ? sel.defaultZapocetPercent : undefined;
        const examDefaultRaw = sel && sel.defaultExamPercent ? sel.defaultExamPercent : undefined;
        const zapDefault = zapDefaultRaw ? stripPercent(zapDefaultRaw) : undefined;
        const examDefault = examDefaultRaw ? stripPercent(examDefaultRaw) : undefined;
        return {
          ...prev,
          odbor: value,
          type: sel && sel.studyType ? (sel.studyType as string) : prev.type,
          year: newYear,
          zapocetPercent: zapDefault ?? prev.zapocetPercent,
          examPercent: examDefault ?? prev.examPercent,
        };
      }

      // When evaluation type changes to Zápočet + Skúška, ensure percents are present
      if (name === "evaluationType") {
        // if user selected the combined type and percents are empty, try to fill
        if (value === "Zápočet + Skúška") {
          const sel = programs.find((p) => p.programId === course.odbor) as ProgramOption | undefined;
          const zapDefault = sel && sel.defaultZapocetPercent ? sel.defaultZapocetPercent : undefined;
          const examDefault = sel && sel.defaultExamPercent ? sel.defaultExamPercent : undefined;
          return {
            ...prev,
            evaluationType: value as EvaluationType,
            zapocetPercent: prev.zapocetPercent || zapDefault || "40",
            examPercent: prev.examPercent || examDefault || "60",
          };
        }
      }

      return {
        ...prev,
        [name]:
          name === "year" || name === "credits"
            ? Number(value)
            : (value as string | Semester | StudyType | EvaluationType),
      };
    });
  };

  // Sync type/year when programs load or odbor changes (handles edit prefills)
  useEffect(() => {
    if (!course.odbor) return;
    const sel = programs.find((p) => p.programId === course.odbor);
    if (!sel) return;
    setCourse((prev) => {
      const duration = typeof sel.durationYears === "number" ? sel.durationYears : undefined;
      const desiredType = sel.studyType ? (sel.studyType as string) : prev.type;
      const desiredYear = duration ? Math.min(Math.max(prev.year || 1, 1), duration) : prev.year || 1;

      // Only update if something would actually change
      if (prev.type === desiredType && prev.year === desiredYear) return prev;
      return { ...prev, type: desiredType, year: desiredYear };
    });
  }, [programs, course.odbor]);

  const handleSelectTeacher = (teacher: Teacher) => {
    console.log("🔵 handleSelectTeacher CALLED!");
    console.log("🔵 Teacher received:", teacher);
    console.log("🔵 showModal:", showModal);
    
    if (!showModal) {
      console.log("❌ showModal is null, returning early!");
      return;
    }
    
    setCourse((prev: CourseFormData) => {
      console.log("🔵 Previous course state:", prev);
      
      if (showModal === "veduci") {
        console.log("✅ Setting veduci to:", teacher);
        const updated = { ...prev, veduci: teacher };
        console.log("✅ New course state:", updated);
        return updated;
      }
      
      const currentList = prev[showModal] || [];
      const alreadySelected = currentList.some((t: Teacher) => t.user.username === teacher.user.username);
      const newList = alreadySelected
        ? currentList.filter((t: Teacher) => t.user.username !== teacher.user.username)
        : [...currentList, teacher];
      console.log("✅ Updated list for", showModal, ":", newList);
      return { ...prev, [showModal]: newList };
    });
    
    console.log("🔵 Closing modal...");
    setShowModal(null);
    console.log("🔵 handleSelectTeacher FINISHED!");
  };

  // ===========================
  // Submit (Create/Update)
  // ===========================
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    // Build payload the backend expects
    // Ensure percents include '%' when sending to backend
    const asPercent = (v?: string | null) => {
      if (v === null || v === undefined || v === "") return null;
      const s = String(v).trim();
      return s.endsWith("%") ? s : `${s}%`;
    };

    const payload = {
      name: course.name,
      code: course.code || null,
      credits: course.credits,
      year: course.year,
      semester: course.semester, // backend uses String; you use "Zimný"/"Letný"
      evaluationType: course.evaluationType || null,
      zapocetPercent: asPercent(course.zapocetPercent) || null,
      examPercent: asPercent(course.examPercent) || null,
      programId: course.odbor || null, // UUID string
      facultyId: course.faculty || null, // UUID string
    };

    console.log("📤 Sending payload:", payload);
    console.log("📋 Code being sent:", payload.code);
    console.log("📋 EvaluationType being sent:", payload.evaluationType);
    console.log("📋 ZapocetPercent being sent:", payload.zapocetPercent);
    console.log("📋 ExamPercent being sent:", payload.examPercent);

    const token = localStorage.getItem("token");

    try {
      setLoadingMessage(isEditing ? "Upravujem predmet..." : "Pridávam predmet...");
      setShowLoadingModal(true);
      
      const url = isEditing
        ? `http://localhost:8080/admin/subjects/${id}`
        : "http://localhost:8080/admin/subjects";
      const method = isEditing ? "PUT" : "POST";
      
      console.log(`🌐 Making ${method} request to:`, url);

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      setShowLoadingModal(false);

      if (!res.ok) {
        const err = await res.json().catch(() => ({}));
        const msg =
          err?.details ||
          err?.error ||
          `Neúspešné ${isEditing ? "upravovanie" : "vytvorenie"} predmetu`;
        setErrorModalData({
          title: "Chyba",
          message: msg,
          type: "error",
        });
        setShowErrorModal(true);
        return;
      }

      // Get the subject ID (from response if creating, or from route param if editing)
      const savedSubject = await res.json();
      const subjectId = isEditing ? id : savedSubject.subjectId;

      // Now save teacher assignments - NEW FORMAT: [{teacherId, role}, ...]
      console.log("📊 Current course state:", {
        veduci: course.veduci,
        lecturers: course.lecturers,
        tutors: course.tutors
      });
      
      const teacherPayload: Array<{teacherId: string, role: string}> = [];
      
      // Add veduci as "leader" - check both 'teacherId' and 'id' properties
      if (course.veduci) {
        const veduciId = (course.veduci as any).teacherId || (course.veduci as any).id;
        if (veduciId) {
          teacherPayload.push({
            teacherId: veduciId,
            role: "leader"
          });
          console.log("✅ Added veduci with ID:", veduciId);
        }
      }
      
      // Add lecturers as "lecturer"
      if (course.lecturers && course.lecturers.length > 0) {
        course.lecturers.forEach((t: Teacher) => {
          const teacherId = (t as any).teacherId || (t as any).id;
          if (teacherId) {
            teacherPayload.push({
              teacherId: teacherId,
              role: "lecturer"
            });
          }
        });
      }
      
      // Add tutors as "tutor"
      if (course.tutors && course.tutors.length > 0) {
        course.tutors.forEach((t: Teacher) => {
          const teacherId = (t as any).teacherId || (t as any).id;
          if (teacherId) {
            teacherPayload.push({
              teacherId: teacherId,
              role: "tutor"
            });
          }
        });
      }

      console.log("📤 Assigning teachers to subject:", subjectId);
      console.log("📤 Teacher payload (NEW FORMAT):", teacherPayload);

      // Debug: ensure token is present and visible in console (only length and prefix for safety)
      try {
        console.log("🔐 Token present:", !!token, "length:", token ? token.length : 0, "preview:", token ? token.slice(0, 8) + '...' : 'none');
      } catch (e) {
        console.warn("Could not log token info", e);
      }

      const teacherRes = await fetch(`http://localhost:8080/api/v2/subjects/${subjectId}/teachers`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(teacherPayload),
      });

      console.log("📥 Teacher assignment response status:", teacherRes.status);

      if (!teacherRes.ok) {
        const errorData = await teacherRes.json().catch(() => ({}));
        console.error("❌ Teacher assignment failed:", errorData);
        if (teacherRes.status === 403) {
          setErrorModalData({
            title: "Nedostatočné oprávnenie",
            message: "Nemáte oprávnenie priraďovať učiteľov. Prihláste sa ako administrátor alebo kontaktujte správcu.",
            type: "error",
          });
        } else {
          setErrorModalData({
            title: "Čiastočný úspech",
            message: "Predmet bol uložený, ale nepodarilo sa priradiť učiteľov. Skúste ich priradiť znova.",
            type: "warning",
          });
        }
        setShowErrorModal(true);
        // Stay on the form so the user can retry assigning teachers.
        // Do not navigate back on failure; simply return to allow retry.
        return;
      }

      const teacherResult = await teacherRes.json();
      console.log("✅ Teachers assigned successfully:", teacherResult);

      // On success, show success modal then navigate back
      setErrorModalData({
        title: "Úspech",
        message: isEditing ? "Predmet bol úspešne upravený!" : "Predmet bol úspešne pridaný!",
        type: "success",
      });
      setShowErrorModal(true);
      
      // Navigate after a short delay to let user see the success message
      setTimeout(() => {
        navigate("/admin/courses");
      }, 1500);
    } catch (error) {
      setShowLoadingModal(false);
      setErrorModalData({
        title: "Chyba pripojenia",
        message: "Nepodarilo sa pripojiť k serveru. Skontrolujte pripojenie.",
        type: "error",
      });
      setShowErrorModal(true);
    }
  };

  // ===========================
  // Render
  // ===========================
  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>
        {isEditing ? "Upraviť predmet" : "Pridať nový predmet"}
      </h1>

      <form onSubmit={handleSubmit} className={styles.form}>
        {/* === Základné informácie === */}
        <div className={styles.row}>
          <div>
            <label>Názov predmetu</label>
            <input
              name="name"
              value={course.name}
              onChange={handleChange}
              required
              disabled={loadingSubject}
            />
          </div>
          <div>
            <label>Kód predmetu</label>
            <input
              name="code"
              value={course.code}
              onChange={handleChange}
              disabled={loadingSubject}
            />
          </div>
        </div>

        <div className={styles.row}>
          <div>
            <label>Fakulta</label>
            <select
              name="faculty"
              value={course.faculty}
              onChange={handleChange}
              disabled={loadingFaculties || loadingSubject}
            >
              <option value="">
                {loadingFaculties ? "Načítavam..." : "Vyber fakultu"}
              </option>
              {faculties.map((f) => (
                <option key={f.facultyId} value={f.facultyId}>
                  {f.abbreviation ? `${f.abbreviation} ▸ ${f.name}` : f.name}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Odbor (Program)</label>
            <select
              name="odbor"
              value={course.odbor}
              onChange={handleChange}
              disabled={loadingPrograms || loadingSubject}
            >
              <option value="">
                {loadingPrograms
                  ? "Načítavam..."
                  : course.faculty
                  ? "Vyber program"
                  : "Vyber program (voliteľné)"}
              </option>
              {shownPrograms.map((p) => (
                <option key={p.programId} value={p.programId}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>

        <div className={styles.row}>
          <div>
            <label>Rok štúdia</label>
            <select
              name="year"
              value={course.year}
              onChange={handleChange}
              disabled={loadingSubject}
            >
              {Array.from({ length: maxYear }, (_, i) => i + 1).map((y) => (
                <option key={y} value={y}>
                  {y}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Semester</label>
            <select
              name="semester"
              value={course.semester}
              onChange={handleChange}
              disabled={loadingSubject}
            >
              {SEMESTERS.map((s) => (
                <option key={s} value={s}>
                  {s}
                </option>
              ))}
            </select>
          </div>
          <div>
            <label>Typ štúdia</label>
            <select
              name="type"
              value={course.type}
              onChange={handleChange}
              disabled={loadingSubject}
            >
              <option value="">Vyber typ</option>
              {STUDY_TYPES.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>
          </div>
        </div>

        {/* === Hodnotenie (UI-only) === */}
        <div className={styles.section}>
          <h3>Typ hodnotenia</h3>
          <select
            name="evaluationType"
            value={course.evaluationType}
            onChange={handleChange}
            disabled={loadingSubject}
          >
            <option value="">Vyber typ</option>
            {EVAL_TYPES.map((e) => (
              <option key={e} value={e}>
                {e}
              </option>
            ))}
          </select>

          {course.evaluationType === "Zápočet + Skúška" && (
            <div className={styles.row}>
              <div>
                <label>Zápočet (%)</label>
                <input
                  type="number"
                  name="zapocetPercent"
                  value={course.zapocetPercent}
                  onChange={handleChange}
                  min="0"
                  max="100"
                  disabled={loadingSubject}
                />
              </div>
              <div>
                <label>Skúška (%)</label>
                <input
                  type="number"
                  name="examPercent"
                  value={course.examPercent}
                  onChange={handleChange}
                  min="0"
                  max="100"
                  disabled={loadingSubject}
                />
              </div>
            </div>
          )}
        </div>

        {/* === Učitelia (UI-only) === */}
        <div className={styles.section}>
          <h3>Učitelia</h3>

          <div className={styles.teacherRoles}>
            {/* Teachers */}
            <div className={styles.teacherRole}>
              <label>Učitelia predmetu</label>
              {course.veduci ? (
                <div className={styles.assigned}>
                  {course.veduci.name} ({course.veduci.faculty?.name || "N/A"})
                </div>
              ) : (
                <div className={styles.empty}>Žiadny</div>
              )}
              <button
                type="button"
                onClick={() => setShowModal("veduci")}
                className={styles.addButton}
                disabled={loadingTeachers || loadingSubject}
              >
                {course.veduci ? "Zmeniť" : "Pridať"}
              </button>
            </div>
          </div>
        </div>

        <button type="submit" className={styles.saveButton} disabled={loadingSubject}>
          {isEditing ? "Uložiť zmeny" : "Pridať predmet"}
        </button>
      </form>

      {/* === MODAL === */}
      {showModal && (
        <TeacherSelectionModal
          teachers={teachers}
          loadingTeachers={loadingTeachers}
          onSelectTeacher={handleSelectTeacher}
          onClose={() => setShowModal(null)}
        />
      )}

      {/* Modals */}
      <LoadingModal isOpen={showLoadingModal} message={loadingMessage} />
      
      <ConfirmModal
        isOpen={showConfirmModal}
        title={confirmModalData.title}
        message={confirmModalData.message}
        onConfirm={confirmModalData.onConfirm}
        onCancel={() => setShowConfirmModal(false)}
        type="warning"
      />
      
      <ErrorModal
        isOpen={showErrorModal}
        title={errorModalData.title}
        message={errorModalData.message}
        onClose={() => setShowErrorModal(false)}
        type={errorModalData.type}
      />
    </div>
  );
};
