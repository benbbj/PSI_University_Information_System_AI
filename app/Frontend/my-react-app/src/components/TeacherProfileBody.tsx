import React, { useState, useEffect } from "react";
import styles from "./TeacherProfileBody.module.css";
import { useAuth } from "../AuthContextx";
import ErrorModal from "./ErrorModal";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";

interface TeacherProfile {
  teacherId: string;
  name: string;
  position: string;
  email: string;
  office: string;
  consultation: string;
  phone: string;
  birthDate: string;
  nationality: string;
  facultyName: string;
  thesesSupervised: number;
}

export const TeacherProfileBody: React.FC = () => {
  const { user } = useAuth();
  const [editable, setEditable] = useState(false);
  const [teacher, setTeacher] = useState<TeacherProfile | null>(null);
  const [formData, setFormData] = useState<Partial<TeacherProfile>>({});
  
  // Modal states
  const [isLoading, setIsLoading] = useState(false);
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

  useEffect(() => {
    if (user?.teacherId) {
      fetchTeacherProfile();
      fetchThesesCount();
    }
  }, [user]);

  const fetchTeacherProfile = async () => {
    try {
      setIsLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:8080/admin/users/teacher/${user?.teacherId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!response.ok) throw new Error("Nepodarilo sa načítať profil");

      const data = await response.json();
      const profile: TeacherProfile = {
        teacherId: data.teacherId,
        name: data.name || "",
        position: data.position || "",
        email: data.user?.email || "",
        office: data.office || "",
        consultation: data.consultation || "",
        phone: data.phone || "",
        birthDate: data.birthDate || "",
        nationality: data.nationality || "",
        facultyName: data.faculty?.name || "",
        thesesSupervised: 0, // Will be fetched separately
      };
      
      setTeacher(profile);
      setFormData(profile);
    } catch (error) {
      console.error("Error fetching teacher profile:", error);
      setError({
        title: "Chyba pri načítavaní",
        message: error instanceof Error ? error.message : "Nepodarilo sa načítať profil",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchThesesCount = async () => {
    try {
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:8080/admin/thesis/supervisor/${user?.teacherId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.ok) {
        const theses = await response.json();
        setTeacher(prev => prev ? { ...prev, thesesSupervised: theses.length } : null);
        setFormData(prev => ({ ...prev, thesesSupervised: theses.length }));
      }
    } catch (error) {
      console.error("Error fetching theses count:", error);
    }
  };

  const handleChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    setFormData({ ...formData, [e.target.name]: e.target.value });
  };

  const handleSave = () => {
    setConfirmModal({
      isOpen: true,
      message: "Naozaj chcete uložiť zmeny vo vašom profile?",
      onConfirm: confirmSave,
    });
  };

  const confirmSave = async () => {
    setConfirmModal({ isOpen: false, message: "", onConfirm: () => {} });
    
    try {
      setIsLoading(true);
      const token = localStorage.getItem("token");
      
      const payload = {
        name: formData.name,
        position: formData.position,
        office: formData.office,
        consultation: formData.consultation,
        phone: formData.phone,
        birthDate: formData.birthDate,
        nationality: formData.nationality,
      };

      const response = await fetch(
        `http://localhost:8080/admin/users/teacher/${user?.teacherId}`,
        {
          method: "PUT",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      if (!response.ok) throw new Error("Nepodarilo sa uložiť zmeny");

      setError({
        title: "Úspech",
        message: "✅ Profil bol úspešne aktualizovaný!",
      });
      setEditable(false);
      fetchTeacherProfile(); // Refresh data
    } catch (error) {
      console.error("Error saving profile:", error);
      setError({
        title: "Chyba pri ukladaní",
        message: error instanceof Error ? error.message : "Nepodarilo sa uložiť zmeny",
      });
    } finally {
      setIsLoading(false);
    }
  };

  if (!teacher) {
    return (
      <div className={styles.container}>
        <p>Načítavam profil...</p>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <h2 className={styles.heading}>👨‍🏫 Profil vyučujúceho</h2>

      <div className={styles.header}>
        <div className={styles.avatar}>
          {(formData.name || "??")
            .split(" ")
            .map((n) => n[0])
            .join("")}
        </div>
        <div>
          <h3 className={styles.name}>{formData.name}</h3>
          <p className={styles.position}>{formData.position}</p>
        </div>
      </div>

      <div className={styles.infoRow}>
        <p className={styles.label}>Email:</p>
        <span className={styles.value}>{formData.email}</span>
      </div>

      <div className={styles.infoRow}>
        <p className={styles.label}>Fakulta:</p>
        <span className={styles.value}>{formData.facultyName}</span>
      </div>

      <div className={styles.infoRow}>
        <p className={styles.label}>Kancelária:</p>
        {editable ? (
          <input
            name="office"
            value={formData.office}
            onChange={handleChange}
            className={styles.input}
          />
        ) : (
          <span className={styles.value}>{formData.office}</span>
        )}
      </div>

      <div className={styles.infoRow}>
        <p className={styles.label}>Konzultačné hodiny:</p>
        {editable ? (
          <textarea
            name="consultation"
            value={formData.consultation || ""}
            onChange={handleChange}
            className={styles.input}
            rows={3}
          />
        ) : (
          <span className={styles.value}>{formData.consultation}</span>
        )}
      </div>

      <div className={styles.infoRow}>
        <p className={styles.label}>Telefón:</p>
        {editable ? (
          <input
            name="phone"
            value={formData.phone || ""}
            onChange={handleChange}
            className={styles.input}
          />
        ) : (
          <span className={styles.value}>{formData.phone}</span>
        )}
      </div>

      <div className={styles.infoRow}>
        <p className={styles.label}>Národnosť:</p>
        {editable ? (
          <input
            name="nationality"
            value={formData.nationality || ""}
            onChange={handleChange}
            className={styles.input}
          />
        ) : (
          <span className={styles.value}>{formData.nationality}</span>
        )}
      </div>

      <div className={styles.infoRow}>
        <p className={styles.label}>Počet vedených záverečných prác:</p>
        <span className={styles.value}>{formData.thesesSupervised || 0}</span>
      </div>

      <div className={styles.actions}>
        {editable ? (
          <>
            <button className={styles.cancelBtn} onClick={() => {
              setEditable(false);
              setFormData(teacher);
            }}>
              ❌ Zrušiť
            </button>
            <button className={styles.saveBtn} onClick={handleSave}>
              💾 Uložiť zmeny
            </button>
          </>
        ) : (
          <button className={styles.editBtn} onClick={() => setEditable(true)}>
            ✏️ Upraviť profil
          </button>
        )}
      </div>

      {/* Modals */}
      <LoadingModal isOpen={isLoading} message="Spracúvam..." />
      <ErrorModal
        isOpen={error !== null}
        title={error?.title}
        message={error?.message || ""}
        onClose={() => setError(null)}
        type={error?.title === "Úspech" ? "success" : "error"}
      />
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title="Potvrdiť zmeny"
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal({ isOpen: false, message: "", onConfirm: () => {} })}
        confirmText="Áno, uložiť"
        cancelText="Zrušiť"
        type="info"
      />
    </div>
  );
};
