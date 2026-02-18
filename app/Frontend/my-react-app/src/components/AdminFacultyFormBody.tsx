import React, { useState, useEffect } from "react";
import { useParams, useNavigate } from "react-router-dom";
import styles from "./AdminFacultyFormBody.module.css";
import type { Program } from "../types/Program";
import type { Teacher } from "../types/User";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";
import ErrorModal from "./ErrorModal";

export const AdminFacultyFormBody: React.FC = () => {
  const { id } = useParams();
  const navigate = useNavigate();
  const editing = Boolean(id);
  const token = localStorage.getItem("token") || "";

  // === States ===
  const [name, setName] = useState("");
  const [abbreviation, setAbbreviation] = useState("");
  const [description, setDescription] = useState("");
  const [dean, setDean] = useState<Teacher | null>(null);

  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [loading, setLoading] = useState(true);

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

  // ======================================================
  // 🔹 Helper for safe fetching with Authorization header
  // ======================================================
  const safeFetchJson = async (url: string) => {
    try {
      const res = await fetch(url, {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });
      if (!res.ok) {
        console.warn(`⚠️ ${res.status} ${res.statusText} on ${url}`);
        return [];
      }
      return await res.json();
    } catch (err) {
      console.error(`❌ Failed to fetch ${url}:`, err);
      return [];
    }
  };

  // ======================================================
  // 🔹 Fetch base data (teachers, students, programs)
  // ======================================================
  useEffect(() => {
    const fetchData = async () => {
      try {
        const [teachersData] = await Promise.all([
          safeFetchJson("http://localhost:8080/admin/users/teachers"),
        ]);

        const normalizedTeachers = teachersData.map((t: any) => ({
          ...t,
          teacher_id: t.teacher_id || t.teacherId || t.user_id || t.userId || t.id || "",
          teacherId: t.teacherId || t.teacher_id || t.user_id || t.userId || t.id || "",
        }));

        const normalizedPrograms = programs.map((p: any) => ({
          ...p,
          programId: p.programId || p.id || "",
        }));

        setTeachers(normalizedTeachers);
        setPrograms(normalizedPrograms);
      } catch (err) {
        console.error("❌ Failed to load base data:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [token]);

  // ======================================================
  // 🔹 Fetch faculty data when editing
  // ======================================================
  useEffect(() => {
    if (!editing) return;

    const fetchFaculty = async () => {
      try {
        const res = await fetch(`http://localhost:8080/api/faculty/${id}`, {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) throw new Error(`Failed to fetch faculty: ${res.statusText}`);

        const data = await res.json();
        console.log("Loaded faculty data:", data);

        setName(data.name || "");
        setAbbreviation(data.abbreviation || "");
        setDescription(data.description || "");

        if (data.dekan) {
          const deanId =
            data.dekan.teacherId ||
            data.dekan.teacher_id ||
            data.dekan.id ||
            data.dekan.user_id ||
            data.dekan.userId ||
            "";
          const matched = teachers.find((t) => t.teacherId === deanId) || null;
          setDean(matched || { ...data.dekan, teacherId: deanId });
        } else {
          setDean(null);
        }
      } catch (err) {
        console.error("❌ Error loading faculty:", err);
      }
    };

    fetchFaculty();
  }, [editing, id, token, teachers]);

  // ======================================================
  // 🔹 Submit (Create / Update)
  // ======================================================
  const handleSave = async () => {
    const payload = {
      name,
      abbreviation,
      description,
      dekan_id: dean?.teacherId || null,
    };

    const url = editing
      ? `http://localhost:8080/api/faculty/${id}`
      : "http://localhost:8080/api/faculty";
    const method = editing ? "PUT" : "POST";

    try {
      setLoadingMessage(editing ? "Aktualizujem fakultu..." : "Vytváram fakultu...");
      setShowLoadingModal(true);
      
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
        const msg = await res.text();
        setErrorModalData({
          title: "Chyba",
          message: `Nepodarilo sa uložiť fakultu: ${msg}`,
          type: "error",
        });
        setShowErrorModal(true);
        return;
      }

      setErrorModalData({
        title: "Úspech",
        message: editing ? "Fakulta bola úspešne aktualizovaná!" : "Fakulta bola úspešne vytvorená!",
        type: "success",
      });
      setShowErrorModal(true);
      
      // Navigate after a short delay to let user see the success message
      setTimeout(() => {
        navigate("/admin/faculties");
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

  // ======================================================
  // 🔹 Render
  // ======================================================
  if (loading) return <p>Načítavam údaje...</p>;

  return (
    <div className={styles.container}>
      <h1>{editing ? "Upraviť fakultu" : "Pridať fakultu"}</h1>

      <div className={styles.section}>
        <label>Názov fakulty</label>
        <input value={name} onChange={(e) => setName(e.target.value)} />

        <label>Skratka</label>
        <input value={abbreviation} onChange={(e) => setAbbreviation(e.target.value)} />

        <label>Dekán</label>
        <select
          value={dean?.teacherId || ""}
          onChange={(e) => {
            const selected = teachers.find((t) => t.teacherId === e.target.value) || null;
            setDean(selected);
          }}
        >
          <option value="">-- Vyberte dekána --</option>
          {teachers.map((t) => (
            <option key={t.teacherId} value={t.teacherId}>
              {t.name}
            </option>
          ))}
        </select>

        <label>Popis</label>
        <textarea
          rows={3}
          value={description}
          onChange={(e) => setDescription(e.target.value)}
        />
      </div>
      <button className={styles.saveButton} onClick={handleSave}>
        💾 Uložiť fakultu
      </button>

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
