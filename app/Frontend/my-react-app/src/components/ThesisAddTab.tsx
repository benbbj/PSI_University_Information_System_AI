import React, { useState, useEffect } from "react";
import styles from "./ThesisBody.module.css";
import { useAuth } from "../AuthContextx";
import type { Thesis } from "../types/Thesis";
import ErrorModal from "./ErrorModal";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";

interface Teacher {
  teacherId: string;
  name: string;
}

interface Faculty {
  facultyId: string;
  name: string;
}

export const ThesisAddTab: React.FC<{
  setTheses: React.Dispatch<React.SetStateAction<Thesis[]>>;
}> = ({ setTheses }) => {
  const { user } = useAuth();
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [loading, setLoading] = useState(false);
  
  // Modal states
  const [error, setError] = useState<{ message: string; title?: string } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    message: "",
    onConfirm: () => {},
  });
  
  const [newThesis, setNewThesis] = useState({
    title: "",
    subtitle: "",
    type: "Bakalárska práca",
    description: "",
    instructions: "",
    keywords: "",
    abstract: "",
    supervisorId: user?.teacherId || "",
    consultantId: "",
    opponentId: "",
    facultyId: "",
    department: "Katedra počítačov a informatiky (KPI)",
    primaryLang: "SK",
    secondaryLang: "EN",
    additionalInfo: "",
  });

  useEffect(() => {
    fetchTeachers();
    fetchFaculties();
  }, []);

  const fetchTeachers = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:8080/admin/users/teachers", {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (!response.ok) throw new Error("Nepodarilo sa načítať učiteľov");
      
      const data = await response.json();
      setTeachers(data);
    } catch (error) {
      console.error("Error fetching teachers:", error);
      setError({
        title: "Chyba pri načítavaní",
        message: error instanceof Error ? error.message : "Nepodarilo sa načítať učiteľov",
      });
    } finally {
      setLoading(false);
    }
  };

  const fetchFaculties = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:8080/api/faculty", {
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        credentials: "include",
      });
      
      if (!response.ok) throw new Error("Nepodarilo sa načítať fakulty");
      
      const data = await response.json();
      setFaculties(data);
      
      // Set default faculty if available
      if (data.length > 0 && !newThesis.facultyId) {
        setNewThesis(prev => ({ ...prev, facultyId: data[0].facultyId }));
      }
    } catch (error) {
      console.error("Error fetching faculties:", error);
      setError({
        title: "Chyba pri načítavaní",
        message: error instanceof Error ? error.message : "Nepodarilo sa načítať fakulty",
      });
    } finally {
      setLoading(false);
    }
  };

  const handleAddThesis = async () => {
    if (!newThesis.title || !newThesis.description || !newThesis.supervisorId || !newThesis.facultyId) {
      setError({
        title: "Neúplné údaje",
        message: "Vyplňte všetky povinné polia (Názov, Popis, Vedúci, Fakulta)!",
      });
      return;
    }

    setConfirmModal({
      isOpen: true,
      message: `Naozaj chcete pridať novú tému "${newThesis.title}"?`,
      onConfirm: confirmAddThesis,
    });
  };

  const confirmAddThesis = async () => {
    setConfirmModal({ isOpen: false, message: "", onConfirm: () => {} });
    setLoading(true);
    
    try {
      const token = localStorage.getItem("token");
      const payload: any = {
        title: newThesis.title,
        type: newThesis.type,
        description: newThesis.description,
        instructions: newThesis.instructions,
        supervisorId: newThesis.supervisorId,
        facultyId: newThesis.facultyId,
        department: newThesis.department,
        primaryLang: newThesis.primaryLang,
        secondaryLang: newThesis.secondaryLang,
      };

      // Add optional fields only if they have values
      if (newThesis.subtitle) payload.subtitle = newThesis.subtitle;
      if (newThesis.keywords) payload.keywords = newThesis.keywords;
      if (newThesis.abstract) payload.abstract = newThesis.abstract;
      if (newThesis.consultantId) payload.consultantId = newThesis.consultantId;
      if (newThesis.opponentId) payload.opponentId = newThesis.opponentId;
      if (newThesis.additionalInfo) payload.additionalInfo = newThesis.additionalInfo;

      const response = await fetch("http://localhost:8080/admin/thesis", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify(payload),
      });

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Nepodarilo sa vytvoriť tému");
      }

      const createdThesis = await response.json();
      
      // Map backend response to frontend format
      const mappedThesis: Thesis = {
        id: createdThesis.thesisId,
        title: createdThesis.title,
        subtitle: createdThesis.subtitle,
        type: createdThesis.type,
        description: createdThesis.description,
        instructions: createdThesis.instructions,
        supervisor: createdThesis.supervisorName,
        supervisorId: createdThesis.supervisorId,
        consultant: createdThesis.consultantName,
        consultantId: createdThesis.consultantId,
        opponent: createdThesis.opponentName,
        opponentId: createdThesis.opponentId,
        primaryLang: createdThesis.primaryLang,
        secondaryLang: createdThesis.secondaryLang,
        department: createdThesis.department,
        status: createdThesis.status,
        createdDate: createdThesis.createdAt?.split("T")[0],
        students: createdThesis.students || [],
        keywords: createdThesis.keywords,
        abstract: createdThesis.abstract,
        additionalInfo: createdThesis.additionalInfo,
        facultyId: createdThesis.facultyId,
        facultyName: createdThesis.facultyName,
      };

      setTheses((prev) => [...prev, mappedThesis]);
      
      setError({
        title: "Úspech",
        message: "✅ Téma bola úspešne pridaná!",
      });
      
      // Reset form
      setNewThesis({
        title: "",
        subtitle: "",
        type: "Bakalárska práca",
        description: "",
        instructions: "",
        keywords: "",
        abstract: "",
        supervisorId: user?.teacherId || "",
        consultantId: "",
        opponentId: "",
        facultyId: faculties[0]?.facultyId || "",
        department: "Katedra počítačov a informatiky (KPI)",
        primaryLang: "SK",
        secondaryLang: "EN",
        additionalInfo: "",
      });
    } catch (error: any) {
      console.error("Error creating thesis:", error);
      setError({
        title: "Chyba pri vytváraní témy",
        message: error instanceof Error ? error.message : "Nepodarilo sa vytvoriť tému",
      });
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className={styles.addForm}>
      <h3>📝 Pridať novú tému záverečnej práce</h3>
      
      <input 
        type="text" 
        placeholder="* Názov práce" 
        value={newThesis.title} 
        onChange={(e) => setNewThesis({ ...newThesis, title: e.target.value })} 
        required
      />
      
      <input 
        type="text" 
        placeholder="Podnázov (voliteľné)" 
        value={newThesis.subtitle} 
        onChange={(e) => setNewThesis({ ...newThesis, subtitle: e.target.value })} 
      />
      
      <select 
        value={newThesis.type} 
        onChange={(e) => setNewThesis({ ...newThesis, type: e.target.value })}
      >
        <option value="Bakalárska práca">Bakalárska práca</option>
        <option value="Diplomová práca">Diplomová práca</option>
      </select>
      
      <textarea 
        placeholder="* Popis práce" 
        value={newThesis.description} 
        onChange={(e) => setNewThesis({ ...newThesis, description: e.target.value })} 
        rows={4}
        required
      />
      
      <textarea 
        placeholder="Pokyny na vypracovanie" 
        value={newThesis.instructions} 
        onChange={(e) => setNewThesis({ ...newThesis, instructions: e.target.value })} 
        rows={3}
      />

      <input 
        type="text" 
        placeholder="Kľúčové slová (oddelené čiarkou)" 
        value={newThesis.keywords} 
        onChange={(e) => setNewThesis({ ...newThesis, keywords: e.target.value })} 
      />

      <textarea 
        placeholder="Abstrakt (voliteľné)" 
        value={newThesis.abstract} 
        onChange={(e) => setNewThesis({ ...newThesis, abstract: e.target.value })} 
        rows={3}
      />
      
      <div className={styles.selectRow}>
        <label>* Vedúci práce:</label>
        <select 
          value={newThesis.supervisorId} 
          onChange={(e) => setNewThesis({ ...newThesis, supervisorId: e.target.value })}
          required
        >
          <option value="">-- Vyberte vedúceho --</option>
          {teachers.map((t) => (
            <option key={t.teacherId} value={t.teacherId}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.selectRow}>
        <label>Konzultant (voliteľné):</label>
        <select 
          value={newThesis.consultantId} 
          onChange={(e) => setNewThesis({ ...newThesis, consultantId: e.target.value })}
        >
          <option value="">-- Vyberte konzultanta --</option>
          {teachers.map((t) => (
            <option key={t.teacherId} value={t.teacherId}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.selectRow}>
        <label>Oponent (voliteľné):</label>
        <select 
          value={newThesis.opponentId} 
          onChange={(e) => setNewThesis({ ...newThesis, opponentId: e.target.value })}
        >
          <option value="">-- Vyberte oponenta --</option>
          {teachers.map((t) => (
            <option key={t.teacherId} value={t.teacherId}>
              {t.name}
            </option>
          ))}
        </select>
      </div>

      <div className={styles.selectRow}>
        <label>* Fakulta:</label>
        <select 
          value={newThesis.facultyId} 
          onChange={(e) => setNewThesis({ ...newThesis, facultyId: e.target.value })}
          required
        >
          <option value="">-- Vyberte fakultu --</option>
          {faculties.map((f) => (
            <option key={f.facultyId} value={f.facultyId}>
              {f.name}
            </option>
          ))}
        </select>
      </div>

      <input 
        type="text" 
        placeholder="Katedra" 
        value={newThesis.department} 
        onChange={(e) => setNewThesis({ ...newThesis, department: e.target.value })} 
      />
      
      <div className={styles.langRow}>
        <label>Primárny jazyk:</label>
        <select 
          value={newThesis.primaryLang} 
          onChange={(e) => setNewThesis({ ...newThesis, primaryLang: e.target.value })}
        >
          <option value="SK">Slovenský (SK)</option>
          <option value="EN">Anglický (EN)</option>
        </select>
        <label>Sekundárny jazyk:</label>
        <select 
          value={newThesis.secondaryLang} 
          onChange={(e) => setNewThesis({ ...newThesis, secondaryLang: e.target.value })}
        >
          <option value="EN">Anglický (EN)</option>
          <option value="SK">Slovenský (SK)</option>
        </select>
      </div>

      <textarea 
        placeholder="Dodatočné informácie (voliteľné)" 
        value={newThesis.additionalInfo} 
        onChange={(e) => setNewThesis({ ...newThesis, additionalInfo: e.target.value })} 
        rows={2}
      />

      <button 
        onClick={handleAddThesis} 
        disabled={loading}
        className={styles.saveBtn}
      >
        {loading ? "⏳ Ukladám..." : "💾 Uložiť tému"}
      </button>
      
      <p className={styles.requiredNote}>* Povinné polia</p>
      
      {/* Modals */}
      <LoadingModal isOpen={loading} message="Spracúvam..." />
      <ErrorModal
        isOpen={error !== null}
        title={error?.title}
        message={error?.message || ""}
        onClose={() => setError(null)}
        type={error?.title === "Úspech" ? "success" : "error"}
      />
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title="Potvrdiť vytvorenie témy"
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal({ isOpen: false, message: "", onConfirm: () => {} })}
        confirmText="Áno, pridať"
        cancelText="Zrušiť"
        type="info"
      />
    </div>
  );
};
