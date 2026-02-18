import React, { useState } from "react";
import styles from "./ThesisBody.module.css";
import type { Thesis } from "../types/Thesis";
import type { Student } from "./ThesisBody";
import ErrorModal from "./ErrorModal";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";

interface Props {
  theses: Thesis[];
  setTheses: React.Dispatch<React.SetStateAction<Thesis[]>>;
  students: Student[];
  onUpdate?: () => void;
}

export const ThesisMineTab: React.FC<Props> = ({ theses, setTheses, students, onUpdate }) => {
  const [activeThesis, setActiveThesis] = useState<Thesis | null>(null);
  const [searchStudent, setSearchStudent] = useState("");
  const [selectedStudent, setSelectedStudent] = useState<Student | null>(null);
  
  // Modal states
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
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

  const openAssignModal = (thesis: Thesis) => {
    setActiveThesis(thesis);
    setSearchStudent("");
    setSelectedStudent(null);
  };

  const closeAssignModal = () => {
    setActiveThesis(null);
    setSelectedStudent(null);
  };

  const confirmAssign = async () => {
    if (!selectedStudent || !activeThesis) {
      setError({
        title: "Chýbajúce údaje",
        message: "Vyberte študenta!",
      });
      return;
    }
    
    try {
      setIsLoading(true);
      setLoadingMessage("Priraďujem študenta...");
      
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:8080/admin/thesis/${activeThesis.id}/assign`,
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({ studentId: selectedStudent.studentId }),
        }
      );

      if (!response.ok) {
        const error = await response.json();
        throw new Error(error.error || "Nepodarilo sa priradiť študenta");
      }

      const result = await response.json();
      
      // Update local state with the returned thesis data
      setTheses((prev) =>
        prev.map((t) =>
          t.id === activeThesis.id
            ? {
                ...t,
                assignedStudent: selectedStudent.name,
                status: "Assigned" as const,
                students: result.thesis.students,
              }
            : t
        )
      );
      
      setError({
        title: "Úspech",
        message: "✅ Študent bol úspešne priradený!",
      });
      closeAssignModal();
      
      // Refresh data
      if (onUpdate) onUpdate();
    } catch (error: any) {
      console.error("Error assigning student:", error);
      setError({
        title: "Chyba pri priraďovaní",
        message: error instanceof Error ? error.message : "Nepodarilo sa priradiť študenta",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const unassignStudent = async (thesis: Thesis, studentId: string) => {
    setConfirmModal({
      isOpen: true,
      message: "Naozaj chcete odobrať študenta z tejto témy?",
      onConfirm: () => confirmUnassign(thesis, studentId),
    });
  };

  const confirmUnassign = async (thesis: Thesis, studentId: string) => {
    setConfirmModal({ isOpen: false, message: "", onConfirm: () => {} });
    
    try {
      setIsLoading(true);
      setLoadingMessage("Odstraňujem študenta...");
      
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:8080/admin/thesis/${thesis.id}/unassign/${studentId}`,
        {
          method: "DELETE",
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!response.ok) throw new Error("Nepodarilo sa odobrať študenta");

      // Update local state
      setTheses((prev) =>
        prev.map((t) =>
          t.id === thesis.id
            ? {
                ...t,
                assignedStudent: undefined,
                status: "Available" as const,
                students: [],
              }
            : t
        )
      );
      
      setError({
        title: "Úspech",
        message: "✅ Študent bol úspešne odobraný!",
      });
      
      // Refresh data
      if (onUpdate) onUpdate();
    } catch (error: any) {
      console.error("Error unassigning student:", error);
      setError({
        title: "Chyba pri odstraňovaní",
        message: error instanceof Error ? error.message : "Nepodarilo sa odobrať študenta",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const filteredStudents = students.filter((s) =>
    s.name.toLowerCase().includes(searchStudent.toLowerCase())
  );

  return (
    <>
      <div className={styles.thesisGrid}>
        {theses.map((t) => (
          <div key={t.id} className={styles.myThesisCard}>
            <h3>{t.title}</h3>
            <p><strong>Druh:</strong> {t.type}</p>
            <p><strong>Pokyny:</strong> {t.instructions}</p>
            <p><strong>Jazyk:</strong> {t.primaryLang} / {t.secondaryLang}</p>
            <p><strong>Stav:</strong> <span className={styles[t.status.toLowerCase().replace(" ", "")]}>{t.status}</span></p>

            {t.status === "Available" && (
              <button className={styles.assignButton} onClick={() => openAssignModal(t)}>
                👥 Priradiť študenta
              </button>
            )}
            
            {t.students && t.students.length > 0 && (
              <div>
                <p><strong>Priradení študenti:</strong></p>
                {t.students.map((student) => (
                  <div key={student.studentId} className={styles.assignedStudent}>
                    <span>{student.studentName} ({student.role})</span>
                    <button 
                      className={styles.unassignBtn}
                      onClick={() => unassignStudent(t, student.studentId)}
                      title="Odobrať študenta"
                    >
                      ✖
                    </button>
                  </div>
                ))}
              </div>
            )}
          </div>
        ))}
      </div>

      {activeThesis && (
        <div className={styles.modalOverlay}>
          <div className={styles.modalContainer}>
            <h3>Priradenie študenta</h3>
            <p><strong>Téma:</strong> {activeThesis.title}</p>
            <input
              type="text"
              placeholder="🔍 Vyhľadať študenta..."
              value={searchStudent}
              onChange={(e) => setSearchStudent(e.target.value)}
              className={styles.modalSearch}
            />

            <div className={styles.modalStudentList}>
              {filteredStudents.map((s) => (
                <div
                  key={s.studentId}
                  onClick={() => setSelectedStudent(s)}
                  className={`${styles.modalStudentItem} ${
                    selectedStudent?.studentId === s.studentId ? styles.selectedStudent : ""
                  }`}
                >
                  {s.name} — {s.program} ({s.year}. ročník)
                </div>
              ))}
              {filteredStudents.length === 0 && (
                <p className={styles.noResults}>Žiadni študenti nevyhovujú filtru.</p>
              )}
            </div>

            <div className={styles.modalActions}>
              <button className={styles.cancelBtn} onClick={closeAssignModal}>❌ Zrušiť</button>
              <button className={styles.confirmBtn} onClick={confirmAssign}>✅ Potvrdiť</button>
            </div>
          </div>
        </div>
      )}
      
      {/* Modals */}
      <LoadingModal isOpen={isLoading} message={loadingMessage} />
      <ErrorModal
        isOpen={error !== null}
        title={error?.title}
        message={error?.message || ""}
        onClose={() => setError(null)}
        type={error?.title === "Úspech" ? "success" : "error"}
      />
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title="Potvrdiť akciu"
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal({ isOpen: false, message: "", onConfirm: () => {} })}
        confirmText="Áno"
        cancelText="Nie"
        type="warning"
      />
    </>
  );
};
