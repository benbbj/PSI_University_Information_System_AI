import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import styles from "./AdminStudentFormBody.module.css";
import type { Faculty } from "../types/Faculty";
import type { Program } from "../types/Program";
import LoadingModal from "./LoadingModal";
import ErrorModal from "./ErrorModal";

// Temporary form type that matches UI structure (flat with optional fields)
interface StudentFormData {
  // User fields (flattened)
  user_id?: string;
  username: string;
  email: string;
  role: "student" | "teacher" | "admin";
  
  // Student fields
  student_id?: string;
  name: string;
  chipCard?: string;
  studentNumber?: string;
  studyNumber?: string;
  birthDate?: string;
  birthPlace?: string;
  personalId?: string;
  idCard?: string;
  passport?: string;
  nationality?: string;
  maritalStatus?: string;
  healthStatus?: string;
  permanentAddress?: string;
  postalAddress?: string;
  phone?: string;
  
  // Relations
  faculty: Faculty | null;
  program?: Program | null;
  
  // Nested objects for UI
  bank: { account: string; iban: string };
  variableSymbols: { housing: string; study: string[]; other: string[] };
  
  // Auth/session fields
  createdAt?: string;
  lastLogin?: string;
  isActive?: boolean;
  session?: { token: string; expiresAt: string };
  permissions?: string[];
  consentData?: string;
  consentOffers?: string;
}

export const AdminStudentFormBody: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(id);

  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [selectedProgram, setSelectedProgram] = useState<Program | null>(null);
  const [loading, setLoading] = useState(true);

  const [form, setForm] = useState<StudentFormData>({
    user_id: "",
    username: "",
    email: "",
    role: "student",
    createdAt: new Date().toISOString(),
    lastLogin: new Date().toISOString(),
    isActive: true,
    session: { token: "", expiresAt: "" },
    permissions: ["VIEW_PROFILE"],
    student_id: "",
    name: "",
    chipCard: "",
    studentNumber: "",
    studyNumber: "",
    birthDate: "",
    birthPlace: "",
    personalId: "",
    idCard: "",
    passport: "",
    nationality: "",
    maritalStatus: "",
    healthStatus: "",
    permanentAddress: "",
    postalAddress: "",
    phone: "",
    faculty: null,
    bank: { account: "", iban: "" },
    consentData: "",
    consentOffers: "",
    variableSymbols: { housing: "", study: [], other: [] },
  });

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
  // Fetch faculties and programs
  // ===============================
  useEffect(() => {
    const fetchBaseData = async () => {
      try {
        const [facRes, progRes] = await Promise.all([
          fetch("http://localhost:8080/api/faculty", {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }),
          fetch("http://localhost:8080/admin/programs", {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }),
        ]);

        if (!facRes.ok) throw new Error("Failed to load faculties");
        if (!progRes.ok) throw new Error("Failed to load programs");

        const [facData, progData] = await Promise.all([
          facRes.json(),
          progRes.json(),
        ]);

        // Normalize program objects into the Odbor-like shape so the select can bind to `id`
        const normalizedPrograms = progData.map((p: any) => ({
          // ensure both `programId` and `id` are available for compatibility
          programId: p.programId || p.id?.toString(),
          id: p.programId || p.id?.toString(),
          name: p.name,
          faculty: p.faculty?.name || "",
          leadingTeacher: null,
          studyType: p.studyType,
          durationYears: p.durationYears,
          info: p.info,
          years: [],
          students: [],
        })) as Program[];

        setFaculties(facData);
        setPrograms(normalizedPrograms);
      } catch (err) {
        console.error("❌ Failed to load faculties/programs:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchBaseData();
  }, [token]);

  // ===============================
  // Fetch student (edit mode)
  // ===============================
  useEffect(() => {
    if (!editing) return;
    const fetchStudent = async () => {
      try {
        const res = await fetch(
          `http://localhost:8080/admin/users/student/${id}`,
          {
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`,
            },
          }
        );

        if (!res.ok) throw new Error("Failed to fetch student data");
        const data = await res.json();
        console.log("📦 Student data received:", data);

        // Set form values
        setForm((prev) => ({
          ...prev,
          student_id: data.studentId || "",
          user_id: data.user?.userId || "",
          username: data.user?.username || "",
          email: data.user?.email || "",
          faculty: data.faculty
            ? {
                facultyId: data.faculty.facultyId,
                name: data.faculty.name,
                description: data.faculty.description,
              }
            : null,
          name: data.name || "",
          chipCard: data.chipCard || "",
          studentNumber: data.studentNumber || "",
          studyNumber: data.studyNumber || "",
          birthDate: data.birthDate || "",
          birthPlace: data.birthPlace || "",
          personalId: data.personalId || "",
          idCard: data.idCard || "",
          passport: data.passport || "",
          nationality: data.nationality || "",
          maritalStatus: data.maritalStatus || "",
          healthStatus: data.healthStatus || "",
          permanentAddress: data.permanentAddress || "",
          postalAddress: data.postalAddress || "",
          phone: data.phone || "",
          bank: {
            account: data.bankAccount || "",
            iban: data.bankIban || "",
          },
          consentData: data.consentData || "",
          consentOffers: data.consentOffers || "",
          variableSymbols: {
            housing: data.variableSymbolHousing || "",
            study: data.variableSymbolStudy || [],
            other: data.variableSymbolOther || [],
          },
        }));

        // Program fix
        if (data.program) {
          const normalizedProg = {
            programId: data.program.programId || data.program.id?.toString(),
            id: data.program.programId || data.program.id?.toString(),
            name: data.program.name,
            faculty: data.program.faculty?.name || "",
            leadingTeacher: null,
            studyType: data.program.studyType,
            durationYears: data.program.durationYears,
            info: data.program.info,
            years: [],
            students: [],
          } as any;
          setSelectedProgram(normalizedProg);
          console.log("✅ Selected program set:", normalizedProg);
        }
      } catch (err) {
        console.error("❌ Error loading student:", err);
      }
    };
    fetchStudent();
  }, [editing, id, token]);

  // Ensure selectedProgram points to the object from `programs` once programs are loaded.
  // This fixes the case where we set a lightweight selectedProgram from the student payload
  // before the programs list was fetched — the select needs the actual item reference (matching programId).
  useEffect(() => {
    if (!selectedProgram || programs.length === 0) return;
    const found = programs.find((p) => p.programId === selectedProgram.programId);
    if (found) setSelectedProgram(found);
  }, [programs, selectedProgram]);

  // ===============================
  // Handle input changes
  // ===============================
  const handleChange = (
    e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>
  ) => {
    const { name, value } = e.target;

    if (name === "faculty") {
      const selected = faculties.find((f) => f.facultyId === value) || null;
      setForm((prev: StudentFormData) => ({ ...prev, faculty: selected }));
    } else if (name === "program") {
      const selected = programs.find((p) => p.programId === value) || null;
      setSelectedProgram(selected);
    } else {
      setForm((prev: StudentFormData) => ({ ...prev, [name]: value }));
    }
  };

  // ===============================
  // Submit form
  // ===============================
  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    const payload = {
      username: form.username,
      email: form.email,
      faculty_id: form.faculty?.facultyId,
      program_id: selectedProgram?.programId || null,
      name: form.name,
      chipCard: form.chipCard,
      studentNumber: form.studentNumber,
      studyNumber: form.studyNumber,
      birthDate: form.birthDate,
      birthPlace: form.birthPlace,
      personalId: form.personalId,
      idCard: form.idCard,
      passport: form.passport,
      nationality: form.nationality,
      maritalStatus: form.maritalStatus,
      healthStatus: form.healthStatus,
      permanentAddress: form.permanentAddress,
      postalAddress: form.postalAddress,
      phone: form.phone,
      bankAccount: form.bank.account,
      bankIban: form.bank.iban,
      consentData: form.consentData,
      consentOffers: form.consentOffers,
      variableSymbolHousing: form.variableSymbols.housing,
      variableSymbolStudy: form.variableSymbols.study,
      variableSymbolOther: form.variableSymbols.other,
    };

    const url = editing
      ? `http://localhost:8080/admin/users/student/${id}`
      : "http://localhost:8080/admin/users/student";
    const method = editing ? "PUT" : "POST";

    setLoadingMessage(editing ? "Ukladám zmeny..." : "Pridávam študenta...");
    setShowLoadingModal(true);

    try {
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
        const text = await res.text();
        console.error("Server response:", text);
        setErrorModalData({
          title: "Chyba",
          message: "Chyba pri ukladaní študenta.",
          type: "error"
        });
        setShowErrorModal(true);
        return;
      }

      setErrorModalData({
        title: "Úspech",
        message: editing ? "Zmeny boli úspešne uložené!" : "Študent bol úspešne pridaný!",
        type: "success"
      });
      setShowErrorModal(true);
      setTimeout(() => {
        navigate("/admin/users");
      }, 1500);
    } catch (err) {
      console.error(err);
      setShowLoadingModal(false);
      setErrorModalData({
        title: "Chyba pripojenia",
        message: "Chyba spojenia so serverom.",
        type: "error"
      });
      setShowErrorModal(true);
    }
  };

  if (loading) return <p>Načítavam fakulty a programy...</p>;

  // ===============================
  // RETURN FORM
  // ===============================
  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>
        {editing ? "Upraviť študenta" : "Pridať nového študenta"}
      </h1>

      <form className={styles.form} onSubmit={handleSubmit}>
        <h2 className={styles.sectionTitle}>👤 Osobné údaje</h2>
        <div className={styles.row}>
          <label>
            Meno a priezvisko:
            <input name="name" value={form.name} onChange={handleChange} />
          </label>
          <label>
            Štátna príslušnosť:
            <input
              name="nationality"
              value={form.nationality}
              onChange={handleChange}
            />
          </label>
        </div>

        {/* === FAKULTA + PROGRAM === */}
        <div className={styles.row}>
          <label>
            Fakulta:
            <select
              name="faculty"
              value={form.faculty?.facultyId || ""}
              onChange={handleChange}
            >
              <option value="">-- Vyber fakultu --</option>
              {faculties.map((f) => (
                <option key={f.facultyId} value={f.facultyId}>
                  {f.name}
                </option>
              ))}
            </select>
          </label>

          <label>
            Študijný program:
            <select
              name="program"
              value={selectedProgram?.programId || ""}
              onChange={handleChange}
            >
              <option value="">-- Vyber program --</option>
              {programs.map((p) => (
                <option key={p.programId} value={p.programId}>
                  {p.name} ({p.studyType})
                </option>
              ))}
            </select>
          </label>
        </div>

        <div className={styles.row}>
          <label>
            Dátum narodenia:
            <input
              type="date"
              name="birthDate"
              value={form.birthDate}
              onChange={handleChange}
            />
          </label>
          <label>
            Miesto narodenia:
            <input
              name="birthPlace"
              value={form.birthPlace}
              onChange={handleChange}
            />
          </label>
        </div>

        <div className={styles.row}>
          <label>
            Rodné číslo:
            <input
              name="personalId"
              value={form.personalId}
              onChange={handleChange}
            />
          </label>
          <label>
            Stav:
            <input
              name="maritalStatus"
              value={form.maritalStatus}
              onChange={handleChange}
            />
          </label>
        </div>

        <div className={styles.row}>
          <label>
            Zdravotný stav:
            <input
              name="healthStatus"
              value={form.healthStatus}
              onChange={handleChange}
            />
          </label>
        </div>

        {/* === DOKLADY === */}
        <h2 className={styles.sectionTitle}>🪪 Doklady</h2>
        <div className={styles.row}>
          <label>
            Číslo OP:
            <input name="idCard" value={form.idCard} onChange={handleChange} />
          </label>
          <label>
            Cestovný pas:
            <input
              name="passport"
              value={form.passport}
              onChange={handleChange}
            />
          </label>
        </div>

        <div className={styles.row}>
          <label>
            Čipová karta:
            <input
              name="chipCard"
              value={form.chipCard}
              onChange={handleChange}
            />
          </label>
        </div>

        {/* === ŠTÚDIUM === */}
        <h2 className={styles.sectionTitle}>🎓 Štúdium</h2>
        <div className={styles.row}>
          <label>
            Číslo študenta:
            <input
              name="studentNumber"
              value={form.studentNumber}
              onChange={handleChange}
            />
          </label>
          <label>
            Číslo štúdia:
            <input
              name="studyNumber"
              value={form.studyNumber}
              onChange={handleChange}
            />
          </label>
        </div>

        {/* === ADRESY === */}
        <h2 className={styles.sectionTitle}>🏠 Adresy</h2>
        <div className={styles.row}>
          <label>
            Trvalé bydlisko:
            <input
              name="permanentAddress"
              value={form.permanentAddress}
              onChange={handleChange}
            />
          </label>
          <label>
            Poštová adresa:
            <input
              name="postalAddress"
              value={form.postalAddress}
              onChange={handleChange}
            />
          </label>
        </div>

        {/* === KONTAKT === */}
        <h2 className={styles.sectionTitle}>📞 Kontakt</h2>
        <div className={styles.row}>
          <label>
            Telefón:
            <input name="phone" value={form.phone} onChange={handleChange} />
          </label>
          <label>
            E-mail:
            <input name="email" value={form.email} onChange={handleChange} />
          </label>
        </div>

        {/* === BANKA === */}
        <h2 className={styles.sectionTitle}>🏦 Bankové údaje</h2>
        <div className={styles.row}>
          <label>
            Číslo účtu:
            <input
              value={form.bank.account}
              onChange={(e) =>
                setForm({
                  ...form,
                  bank: { ...form.bank, account: e.target.value },
                })
              }
            />
          </label>
          <label>
            IBAN:
            <input
              value={form.bank.iban}
              onChange={(e) =>
                setForm({
                  ...form,
                  bank: { ...form.bank, iban: e.target.value },
                })
              }
            />
          </label>
        </div>

        {/* === VARIABILNÉ SYMBOLY === */}
        <h2 className={styles.sectionTitle}>💰 Variabilné symboly</h2>
        <div className={styles.row}>
          <label>
            Ubytovanie:
            <input
              value={form.variableSymbols.housing}
              onChange={(e) =>
                setForm({
                  ...form,
                  variableSymbols: {
                    ...form.variableSymbols,
                    housing: e.target.value,
                  },
                })
              }
            />
          </label>
          <label>
            Štúdium:
            <input
              value={form.variableSymbols.study.join(", ")}
              onChange={(e) =>
                setForm({
                  ...form,
                  variableSymbols: {
                    ...form.variableSymbols,
                    study: e.target.value.split(",").map((s) => s.trim()),
                  },
                })
              }
            />
          </label>
        </div>

        <div className={styles.row}>
          <label>
            Ostatné:
            <input
              value={form.variableSymbols.other.join(", ")}
              onChange={(e) =>
                setForm({
                  ...form,
                  variableSymbols: {
                    ...form.variableSymbols,
                    other: e.target.value.split(",").map((s) => s.trim()),
                  },
                })
              }
            />
          </label>
        </div>

        {/* === SYSTEM === */}
        <h2 className={styles.sectionTitle}>⚙️ Systémové údaje</h2>
        <div className={styles.row}>
          <label>
            Používateľské meno:
            <input
              name="username"
              value={form.username}
              onChange={handleChange}
            />
          </label>
        </div>

        {/* === SÚHLASY === */}
        <h2 className={styles.sectionTitle}>✅ Súhlasy</h2>
        <div className={styles.checkboxGroup}>
          <label>
            <input
              type="checkbox"
              checked={form.consentData === "Yes"}
              onChange={(e) =>
                setForm({
                  ...form,
                  consentData: e.target.checked ? "Yes" : "No",
                })
              }
            />{" "}
            Súhlas so spracovaním osobných údajov
          </label>

          <label>
            <input
              type="checkbox"
              checked={form.consentOffers === "Yes"}
              onChange={(e) =>
                setForm({
                  ...form,
                  consentOffers: e.target.checked ? "Yes" : "No",
                })
              }
            />{" "}
            Súhlas so zasielaním firemných ponúk
          </label>
        </div>

        <div className={styles.buttons}>
          <button type="submit" className={styles.saveBtn}>
            💾 {editing ? "Uložiť zmeny" : "Pridať študenta"}
          </button>
          <button
            type="button"
            className={styles.cancelBtn}
            onClick={() => navigate("/admin/users")}
          >
            Zrušiť
          </button>
        </div>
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
