import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import styles from "./AdminTeacherFormBody.module.css";
import type { Faculty } from "../types/Faculty";
import LoadingModal from "./LoadingModal";
import ErrorModal from "./ErrorModal";

// Form-specific type that flattens User + Teacher for UI
interface TeacherFormData {
  // IDs (for internal use)
  teacher_id?: string;
  user_id?: string;
  
  // User fields
  username: string;
  email: string;
  role: "teacher" | "student" | "admin";
  createdAt: string;
  lastLogin: string;
  isActive: boolean;
  session: { token: string; expiresAt: string; ipAddress?: string; userAgent?: string };
  permissions: string[];
  
  // Teacher-specific fields
  name: string;
  position: string;
  office: string;
  consultation: string;
  courses: string[];
  thesesSupervised: number;
  phone: string;
  nationality: string;
  
  // Faculty relationship
  faculty: any; // Will be Faculty object or empty
  facultyId?: string;
  
  // Additional fields
  bank?: { account: string; iban: string };
  consentData?: string;
  consentOffers?: string;
}

export const AdminTeacherFormBody: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(id);

  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState<TeacherFormData>({
    teacher_id: "",
    user_id: "",
    username: "",
    email: "",
    role: "teacher",
    createdAt: new Date().toISOString(),
    lastLogin: new Date().toISOString(),
    isActive: true,
    session: { token: "", expiresAt: "" },
    permissions: ["VIEW_PROFILE", "MANAGE_STUDENTS"],

    name: "",
    position: "",
    office: "",
    consultation: "",
    courses: [],
    thesesSupervised: 0,

    phone: "",
    nationality: "",
    // keep original field for UI, but we also track facultyId
    faculty: "" as unknown as any,
    facultyId: "",

    bank: { account: "", iban: "" },
    consentData: "",
    consentOffers: "",
  });

  const [teacherMeta, setTeacherMeta] = useState<{
    teacherId?: string;
    user?: { userId?: string; username?: string; email?: string; role?: string; createdAt?: string; lastLogin?: string; isActive?: boolean; permissions?: string[] };
    faculty?: { facultyId: string; name: string; description?: string };
    birthDate?: string;
    bankAccount?: string;
    bankIban?: string;
  }>({});

  const token = localStorage.getItem("token") || "";

  // Modal states
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Načítavam...");
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorModalData, setErrorModalData] = useState({
    title: "",
    message: "",
    type: "error" as "error" | "warning" | "success"
  });

  // ===============================
  // Fetch faculties
  // ===============================
  useEffect(() => {
    const run = async () => {
      try {
        const res = await fetch("http://localhost:8080/api/faculty", {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          credentials: "include",
        });
        if (!res.ok) throw new Error(`Failed to load faculties (HTTP ${res.status})`);
        const data = await res.json();
        setFaculties(data);
      } catch (err) {
        console.error("❌ Failed to load faculties:", err);
      } finally {
        setLoading(false);
      }
    };
    run();
  }, [token]);

  // ===============================
  // Fetch existing teacher (edit)
  // ===============================
  useEffect(() => {
    const fetchTeacher = async () => {
      if (!editing) return;
      try {
        const res = await fetch(`http://localhost:8080/admin/users/teacher/${id}`, {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          credentials: "include",
        });
        if (!res.ok) throw new Error(`Failed to load teacher (HTTP ${res.status})`);
        const data = await res.json();
        console.log("✅ Loaded teacher:", data);

        // Map nested fields
        const u = data.user || {};
        const f = data.faculty || null;

        setTeacherMeta({
          teacherId: data.teacherId,
          user: {
            userId: u.userId,
            username: u.username,
            email: u.email,
            role: u.role,
            createdAt: u.createdAt,
            lastLogin: u.lastLogin,
            isActive: u.isActive,
            permissions: u.permissions,
          },
          faculty: f
            ? { facultyId: f.facultyId, name: f.name, description: f.description }
            : undefined,
          birthDate: data.birthDate || "",
          bankAccount: data.bankAccount || "",
          bankIban: data.bankIban || "",
        });

        setForm((prev) => ({
          ...prev,
          teacher_id: data.teacherId || prev.teacher_id,
          user_id: u.userId || prev.user_id,
          username: u.username || prev.username,
          email: u.email || prev.email,
          role: u.role || prev.role,
          createdAt: u.createdAt || prev.createdAt,
          lastLogin: u.lastLogin || prev.lastLogin,
          isActive: u.isActive ?? prev.isActive,
          permissions: u.permissions || prev.permissions,

          name: data.name || "",
          position: data.position || "",
          office: data.office || "",
          consultation: data.consultation || "",

          phone: data.phone || "",
          nationality: data.nationality || "",

          faculty: f || null,                // keep raw object for display if you need
          facultyId: f?.facultyId || "",     // select binds to this

          consentData: data.consentData || "",
          consentOffers: data.consentOffers || "",

          // optional array if present
          // your current teacher entity may not have courses; keep UI consistent
          courses: Array.isArray(data.courses) ? data.courses : [],
        }));
      } catch (err) {
        console.error("❌ Error loading teacher:", err);
        setErrorModalData({
          title: "Chyba načítania",
          message: "Nepodarilo sa načítať údaje učiteľa.",
          type: "error"
        });
        setShowErrorModal(true);
      }
    };

    fetchTeacher();
  }, [editing, id, token]);

  // ===============================
  // Handlers
  // ===============================
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    if (name === "facultyId") {
      setForm((prev) => ({ ...prev, facultyId: value }));
      // also update a lightweight faculty object for display
      const f = faculties.find((x) => x.facultyId === value);
      if (f) {
        setTeacherMeta((m) => ({ ...m, faculty: { facultyId: f.facultyId, name: f.name, description: f.description } }));
      }
      return;
    }
    setForm((prev) => ({ ...prev, [name]: value }));
  };


  const handleConsentToggle = (key: "consentData" | "consentOffers") => (e: React.ChangeEvent<HTMLInputElement>) => {
    setForm((prev) => ({ ...prev, [key]: e.target.checked ? "Yes" : "No" }));
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const token = localStorage.getItem("token");

    const payload = {
      // user-related
      username: form.username,
      email: form.email,
      role: form.role,
      isActive: form.isActive,
      permissions: form.permissions,

      // teacher-related
      name: form.name,
      position: form.position,
      office: form.office,
      consultation: form.consultation,
      phone: form.phone,
      birthDate: (teacherMeta.birthDate || "").toString().substring(0, 10) || undefined,
      nationality: form.nationality,

      bankAccount: form.bank?.account,
      bankIban: form.bank?.iban,

      consentData: form.consentData || undefined,
      consentOffers: form.consentOffers || undefined,

      // faculty relation
      faculty_id: form.facultyId || teacherMeta.faculty?.facultyId || undefined,

      // optional, if your backend uses them
      // courses: form.courses,
    };

    try {
      const method = editing ? "PUT" : "POST";
      const url = editing
        ? `http://localhost:8080/admin/users/teacher/${id}`
        : `http://localhost:8080/admin/users/teacher`;

      setLoadingMessage(editing ? "Ukladám zmeny..." : "Pridávam učiteľa...");
      setShowLoadingModal(true);

      const res = await fetch(url, {
        method,
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        credentials: "include",
        body: JSON.stringify(payload),
      });

      setShowLoadingModal(false);

      if (!res.ok) {
        const txt = await res.text();
        console.error("❌ Save failed:", txt);
        setErrorModalData({
          title: "Chyba",
          message: "Chyba pri ukladaní učiteľa.",
          type: "error"
        });
        setShowErrorModal(true);
        return;
      }

      setErrorModalData({
        title: "Úspech",
        message: editing ? "Zmeny boli úspešne uložené!" : "Učiteľ bol úspešne pridaný!",
        type: "success"
      });
      setShowErrorModal(true);
      setTimeout(() => {
        navigate("/admin/users");
      }, 1500);
    } catch (err) {
      console.error("❌ Error saving teacher:", err);
      setShowLoadingModal(false);
      setErrorModalData({
        title: "Chyba",
        message: "Chyba pri ukladaní učiteľa.",
        type: "error"
      });
      setShowErrorModal(true);
    }
  };

  // ===============================
  // Subjects mock & filters (your original)
  // ===============================

  if (loading) return <p>Načítavam fakulty…</p>;

  // ===============================
  // Render
  // ===============================
  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>
        {editing ? "Upraviť učiteľa" : "Pridať nového učiteľa"}
      </h1>

      <form className={styles.form} onSubmit={handleSubmit}>
        {/* === Personal Info === */}
        <div className={styles.formGroup}>
          <label>Meno a priezvisko</label>
          <input type="text" name="name" value={form.name} onChange={handleChange} required />
        </div>

        <div className={styles.formGroup}>
          <label>Pozícia</label>
          <input type="text" name="position" value={form.position} onChange={handleChange} placeholder="Napr. Profesor, Docent, Asistent" />
        </div>

        <div className={styles.formGroup}>
          <label>Fakulta</label>
          <select name="facultyId" value={form.facultyId || ""} onChange={handleChange} required>
            <option value="">-- Vyberte fakultu --</option>
            {faculties.map((f) => (
              <option key={f.facultyId} value={f.facultyId}>{f.name}</option>
            ))}
          </select>
          {/* Show currently loaded teacher faculty */}
          {teacherMeta.faculty?.name && (
            <small className={styles.hint}>Aktuálne: {teacherMeta.faculty.name}</small>
          )}
        </div>

        <div className={styles.formGroup}>
          <label>Email (používateľ)</label>
          <input type="email" name="email" value={form.email} onChange={handleChange} required />
        </div>

        <div className={styles.formGroup}>
          <label>Používateľské meno</label>
          <input type="text" name="username" value={form.username} onChange={handleChange} />
        </div>

        <div className={styles.formGroup}>
          <label>Telefón</label>
          <input type="text" name="phone" value={form.phone || ""} onChange={handleChange} placeholder="+421 ..." />
        </div>

        <div className={styles.formGroup}>
          <label>Kancelária</label>
          <input type="text" name="office" value={form.office} onChange={handleChange} placeholder="Napr. PK7-312" />
        </div>

        <div className={styles.formGroup}>
          <label>Konzultačné hodiny</label>
          <input type="text" name="consultation" value={form.consultation} onChange={handleChange} placeholder="Napr. Pondelok 10:00–12:00" />
        </div>

        <div className={styles.formGroup}>
          <label>Štátna príslušnosť</label>
          <input type="text" name="nationality" value={form.nationality} onChange={handleChange} />
        </div>

        {/* Bank + BirthDate */}
        <div className={styles.grid2}>
          <div className={styles.formGroup}>
            <label>Dátum narodenia</label>
            <input
              type="date"
              name="birthDate"
              value={(teacherMeta.birthDate || "").toString().substring(0, 10)}
              onChange={(e) => setTeacherMeta((m) => ({ ...m, birthDate: e.target.value }))}
            />
          </div>
        </div>

        {/* Consents */}
        <div className={styles.formGroup}>
          <label className={styles.checkbox}>
            <input
              type="checkbox"
              checked={form.consentData === "Yes"}
              onChange={handleConsentToggle("consentData")}
            />
            <span>Súhlas so spracovaním osobných údajov</span>
          </label>
          <label className={styles.checkbox}>
            <input
              type="checkbox"
              checked={form.consentOffers === "Yes"}
              onChange={handleConsentToggle("consentOffers")}
            />
            <span>Súhlas so zasielaním firemných ponúk</span>
          </label>
        </div>

        <button type="submit" className={styles.submitButton}>
          💾 {editing ? "Uložiť zmeny" : "Pridať učiteľa"}
        </button>
      </form>

      {/* Modals */}
      <LoadingModal isOpen={showLoadingModal} message={loadingMessage} />
      <ErrorModal
        isOpen={showErrorModal}
        title={errorModalData.title}
        message={errorModalData.message}
        type={errorModalData.type}
        onClose={() => setShowErrorModal(false)}
      />
    </div>
  );
};
