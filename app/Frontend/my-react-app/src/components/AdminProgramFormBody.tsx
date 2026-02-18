import React, { useEffect, useState } from "react";
import { useNavigate, useParams } from "react-router-dom";
import styles from "./AdminProgramFormBody.module.css";
import { Save } from "lucide-react";
import type { Teacher, Student } from "../types/User";
import type { StudyType } from "../types/Subject";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";
import ErrorModal from "./ErrorModal";

// Form-specific type with flat structure for UI
interface ProgramFormData {
  id: string;
  name: string;
  faculty: string; // facultyId as string for select
  leadingTeacher: Teacher | null;
  studyType: string;
  durationYears: number;
  info: string;
  years: any[];
  students: Student[];
}

export const AdminProgramFormBody: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams(); // program ID (if editing)
  const isEditing = Boolean(id);

  // === State ===
  const [faculties, setFaculties] = useState<{ facultyId: string; name: string }[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [loading, setLoading] = useState(true);
  const [formData, setFormData] = useState<ProgramFormData>({
    id: "",
    name: "",
    faculty: "",
    leadingTeacher: null,
    studyType: "",
    durationYears: 3,
    info: "",
    years: [],
    students: [],
  });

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

  // =====================================================
  // 🔹 Authenticated fetch helper
  // =====================================================
  const authFetch = async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem("token");
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    };
    const response = await fetch(url, { ...options, headers, credentials: "include" });
    if (!response.ok) throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    return response.json();
  };

  // =====================================================
  // 🔹 Load all data for create/edit
  // =====================================================
  useEffect(() => {
    const loadData = async () => {
      try {
        const [facultyData, teacherData] = await Promise.all([
          authFetch("http://localhost:8080/api/faculty"),
          authFetch("http://localhost:8080/admin/users/teachers"),
          authFetch("http://localhost:8080/admin/users/students"),
        ]);

        setFaculties(facultyData);
        setTeachers(teacherData);

        // --- Editing mode ---
        if (isEditing && id) {
          const programData = await authFetch(`http://localhost:8080/admin/programs/${id}`);

          // Match existing teacher + faculty by IDs (ensure consistency)
          const matchedFacultyId = programData.faculty?.facultyId || "";
          const matchedTeacher =
            teacherData.find((t: Teacher) => t.teacherId === programData.leadingTeacher?.teacherId) || null;

          const mappedStudents: Student[] = (programData.students || []).map((s: any) => ({
            id: s.id || s.studentId,
            name: s.name,
            studentNumber: s.studentNumber,
            email: s.email,
          }));

          setFormData({
            id: programData.programId,
            name: programData.name,
            faculty: matchedFacultyId,
            leadingTeacher: matchedTeacher,
            studyType: programData.studyType || "",
            durationYears: programData.durationYears || 3,
            info: programData.info || "",
            years: programData.years || [],
            students: mappedStudents,
          });
        }
      } catch (err) {
        console.error("Failed to load form data:", err);
      } finally {
        setLoading(false);
      }
    };

    loadData();
  }, [id, isEditing]);

  // =====================================================
  // 🔹 Handlers
  // =====================================================
  const handleSave = async () => {
    try {
      const token = localStorage.getItem("token");
      const method = isEditing ? "PUT" : "POST";
      const url = isEditing
        ? `http://localhost:8080/admin/programs/${id}`
        : "http://localhost:8080/admin/programs";

      const payload = {
        name: formData.name,
        studyType: formData.studyType,
        facultyId: formData.faculty,
        leadingTeacherId: formData.leadingTeacher?.teacherId,
        durationYears: formData.durationYears,
        info: formData.info,
        studentIds: formData.students.map((s: Student) => s.studentId),
      };

      setLoadingMessage(isEditing ? "Upravujem odbor..." : "Vytváram odbor...");
      setShowLoadingModal(true);
      
      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
        },
        body: JSON.stringify(payload),
      });

      setShowLoadingModal(false);

      if (!res.ok) {
        setErrorModalData({
          title: "Chyba",
          message: "Nepodarilo sa uložiť odbor. Skúste to znova.",
          type: "error",
        });
        setShowErrorModal(true);
        return;
      }

      setErrorModalData({
        title: "Úspech",
        message: isEditing ? "Odbor bol úspešne upravený!" : "Odbor bol úspešne vytvorený!",
        type: "success",
      });
      setShowErrorModal(true);
      
      // Navigate after a short delay to let user see the success message
      setTimeout(() => {
        navigate("/admin/programs");
      }, 1500);
    } catch (err) {
      setShowLoadingModal(false);
      setErrorModalData({
        title: "Chyba pripojenia",
        message: "Nepodarilo sa pripojiť k serveru. Skontrolujte pripojenie.",
        type: "error",
      });
      setShowErrorModal(true);
    }
  };

  // =====================================================
  // 🔹 UI
  // =====================================================
  if (loading) return <p className={styles.loading}>Načítavam údaje...</p>;

  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>
        {isEditing ? "Upraviť študijný odbor" : "Pridať nový študijný odbor"}
      </h1>

      <div className={styles.form}>
        <div className={styles.formGrid}>
          <div>
            <label>Názov odboru</label>
            <input
              type="text"
              value={formData.name}
              onChange={(e) => setFormData({ ...formData, name: e.target.value })}
            />
          </div>

          <div>
            <label>Typ štúdia</label>
            <select
              value={formData.studyType}
              onChange={(e) =>
                setFormData({ ...formData, studyType: e.target.value as StudyType })
              }
            >
              <option value="">Vyber typ štúdia</option>
              <option value="Bc">Bakalár</option>
              <option value="Mgr">Inžinierske</option>
              <option value="PhD">PhD</option>
            </select>
          </div>

          <div>
            <label>Fakulta</label>
            <select
              value={formData.faculty}
              onChange={(e) => setFormData({ ...formData, faculty: e.target.value })}
            >
              <option value="">Vyber fakultu</option>
              {faculties.map((f) => (
                <option key={f.facultyId} value={f.facultyId}>
                  {f.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Vedúci odboru</label>
            <select
              value={formData.leadingTeacher?.teacherId || ""}
              onChange={(e) => {
                const teacher =
                  teachers.find((t) => t.teacherId === e.target.value) || null;
                setFormData({ ...formData, leadingTeacher: teacher });
              }}
            >
              <option value="">Vyber vedúceho</option>
              {teachers.map((t) => (
                <option key={t.teacherId} value={t.teacherId}>
                  {t.name}
                </option>
              ))}
            </select>
          </div>

          <div>
            <label>Dĺžka štúdia (roky)</label>
            <input
              type="number"
              min={1}
              max={6}
              value={formData.durationYears}
              onChange={(e) =>
                setFormData({ ...formData, durationYears: parseInt(e.target.value) })
              }
            />
          </div>
        </div>

        <label>Popis odboru</label>
        <textarea
          rows={3}
          value={formData.info}
          onChange={(e) => setFormData({ ...formData, info: e.target.value })}
        />

        <button className={styles.saveBtn} onClick={handleSave}>
          <Save /> {isEditing ? "Uložiť zmeny" : "Vytvoriť odbor"}
        </button>
      </div>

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
