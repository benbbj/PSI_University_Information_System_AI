import { useState, useEffect } from "react";
import styles from "./FinalTermsBody.module.css";
import { useAuth } from "../AuthContextx";
import ErrorModal from "./ErrorModal";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";

interface FinalExamTerm {
  termId: string;
  subject: {
    subjectId: string;
    name: string;
    code: string;
  };
  teacher: {
    teacherId: string;
    name: string;
  };
  room?: {
    roomId: string;
    name: string;
  };
  examDate: string;
  startTime: string;
  endTime: string;
  capacity: number;
  enrolledCount: number;
  availableSpots: number;
  additionalInfo?: string;
  isActive: boolean;
  grade?: {
    examPoints?: number;
    finalGrade?: string;
  };
  isEnrolled: boolean;
  isLocked: boolean; // Locked if < 24h before exam or manually deactivated
}

export const FinalTermsBody = () => {
  const { user } = useAuth();
  const [terms, setTerms] = useState<FinalExamTerm[]>([]);
  const [isLoading, setIsLoading] = useState(false);
  const [error, setError] = useState<{ message: string; title?: string } | null>(null);
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    message: string;
    onConfirm: () => void;
  }>({ isOpen: false, message: "", onConfirm: () => {} });

  useEffect(() => {
    fetchTerms();
  }, [user]);

  const fetchTerms = async () => {
    if (!user) return;

    setIsLoading(true);
    try {
      const token = localStorage.getItem("token");
      
      // Fetch all active terms
      const termsResponse = await fetch("http://localhost:8080/admin/final-exam-terms", {
        headers: { Authorization: `Bearer ${token}` }
      });

      console.log(termsResponse);

      if (!termsResponse.ok) throw new Error("Nepodarilo sa načítať termíny");
      const allTerms = await termsResponse.json();

      // Filter only active terms
      const activeTerms = allTerms.filter((term: any) => term.isActive);

      // If student, fetch their enrollments
      let enrollments: any[] = [];
      let grades: any[] = [];
      
      if (user.role?.toLowerCase() === "student" && user.studentId) {
        const enrollResponse = await fetch(
          `http://localhost:8080/admin/final-exam-enrollments/student/${user.studentId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (enrollResponse.ok) {
          enrollments = await enrollResponse.json();
        }

        // Fetch student grades
        const gradesResponse = await fetch(
          `http://localhost:8080/admin/grades/student/${user.studentId}`,
          { headers: { Authorization: `Bearer ${token}` } }
        );
        if (gradesResponse.ok) {
          grades = await gradesResponse.json();
        }
      }

      // Map terms with enrollment status and locking logic
      const mappedTerms: FinalExamTerm[] = activeTerms.map((term: any) => {
        const examDateTime = new Date(`${term.examDate}T${term.startTime}`);
        const now = new Date();
        const hoursUntilExam = (examDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);
        
        // Lock if less than 24 hours or manually deactivated
        const isLocked = hoursUntilExam < 24 || !term.isActive;
        
        const enrollment = enrollments.find(e => e.term?.termId === term.termId && e.status === "enrolled");
        const grade = grades.find(g => g.examTerm?.termId === term.termId);

        // Calculate available spots: use backend value if available, otherwise calculate
        const enrolledCount = term.enrolledCount || 0;
        const capacity = term.capacity || 0;
        const availableSpots = term.availableSpots !== undefined 
          ? term.availableSpots 
          : Math.max(0, capacity - enrolledCount);

        return {
          termId: term.termId,
          subject: term.subject,
          teacher: term.teacher,
          room: term.room,
          examDate: term.examDate,
          startTime: term.startTime,
          endTime: term.endTime,
          capacity: capacity,
          enrolledCount: enrolledCount,
          availableSpots: availableSpots,
          additionalInfo: term.additionalInfo,
          isActive: term.isActive,
          isEnrolled: !!enrollment,
          isLocked,
          grade: grade ? {
            examPoints: grade.examPoints,
            finalGrade: grade.finalGrade
          } : undefined
        };
      });

      console.log("Mapped terms for display:", mappedTerms);
      console.log("User role:", user?.role);
      console.log("User data:", user);
      mappedTerms.forEach(t => {
        console.log(`Term ${t.subject.name}: availableSpots=${t.availableSpots}, enrolledCount=${t.enrolledCount}, capacity=${t.capacity}, isEnrolled=${t.isEnrolled}, isLocked=${t.isLocked}, isActive=${t.isActive}`);
      });
      setTerms(mappedTerms);
    } catch (err: any) {
      setError({ message: err.message || "Chyba pri načítaní termínov", title: "Chyba" });
    } finally {
      setIsLoading(false);
    }
  };

  const handleEnroll = async (termId: string) => {
    if (!user?.studentId) return;

    setConfirmModal({
      isOpen: true,
      message: "Naozaj sa chcete prihlásiť na tento termín?",
      onConfirm: async () => {
        setConfirmModal({ isOpen: false, message: "", onConfirm: () => {} });
        setIsLoading(true);

        try {
          const token = localStorage.getItem("token");
          const response = await fetch("http://localhost:8080/admin/final-exam-enrollments/enroll", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ termId, studentId: user.studentId })
          });

          if (!response.ok) {
            const errorData = await response.json();
            throw new Error(errorData.error || "Nepodarilo sa prihlásiť");
          }

          setError({ message: "Úspešne ste sa prihlásili na termín", title: "Úspech" });
          await fetchTerms(); // Refresh
        } catch (err: any) {
          setError({ message: err.message || "Chyba pri prihlasovaní", title: "Chyba" });
        } finally {
          setIsLoading(false);
        }
      }
    });
  };

  const handleUnenroll = async (termId: string) => {
    if (!user?.studentId) return;

    setConfirmModal({
      isOpen: true,
      message: "Naozaj sa chcete odhlásiť z tohto termínu?",
      onConfirm: async () => {
        setConfirmModal({ isOpen: false, message: "", onConfirm: () => {} });
        setIsLoading(true);

        try {
          const token = localStorage.getItem("token");
          const response = await fetch("http://localhost:8080/admin/final-exam-enrollments/cancel", {
            method: "POST",
            headers: {
              "Content-Type": "application/json",
              Authorization: `Bearer ${token}`
            },
            body: JSON.stringify({ termId, studentId: user.studentId })
          });

          if (!response.ok) throw new Error("Nepodarilo sa odhlásiť");

          setError({ message: "Úspešne ste sa odhlásili z termínu", title: "Úspech" });
          await fetchTerms(); // Refresh
        } catch (err: any) {
          setError({ message: err.message || "Chyba pri odhlasovaní", title: "Chyba" });
        } finally {
          setIsLoading(false);
        }
      }
    });
  };

  return (
    <div className={styles.container}>
      <h2>🧾 Skúškové termíny</h2>
      <p className={styles.subtitle}>
        {user?.role?.toLowerCase() === "student" 
          ? "Zoznam dostupných skúškových termínov a možnosť prihlásiť sa."
          : "Zoznam všetkých vytvorených skúškových termínov."}
      </p>

      <div className={styles.termList}>
        {terms.map((term) => {
          const examDateTime = new Date(`${term.examDate}T${term.startTime}`);
          const now = new Date();
          const hoursUntilExam = (examDateTime.getTime() - now.getTime()) / (1000 * 60 * 60);
          
          // Debug logging
          if (user?.role?.toLowerCase() === "student") {
            console.log("Student view - Term:", term.subject.name, "Available:", term.availableSpots, "Enrolled:", term.isEnrolled, "Locked:", term.isLocked, "Hours until:", hoursUntilExam);
          }
          
          return (
            <div key={term.termId} className={styles.termCard}>
              <div className={styles.header}>
                <h3>{term.subject.name} ({term.subject.code})</h3>
                <span className={styles.teacher}>{term.teacher.name}</span>
              </div>

              <div className={styles.infoGrid}>
                <p><strong>Dátum:</strong> {new Date(term.examDate).toLocaleDateString('sk-SK')}</p>
                <p><strong>Čas:</strong> {term.startTime} - {term.endTime}</p>
                <p><strong>Miestnosť:</strong> {term.room?.name || "Neurčená"}</p>
                <p><strong>Kapacita:</strong> {term.enrolledCount}/{term.capacity}</p>
                <p><strong>Voľné miesta:</strong> {term.availableSpots}</p>
                {term.isLocked && hoursUntilExam < 24 && hoursUntilExam > 0 && (
                  <p className={styles.warning}><strong>⚠️ Prihlasovanie uzavreté</strong> (menej ako 24h)</p>
                )}
                {!term.isActive && (
                  <p className={styles.warning}><strong>🔒 Termín deaktivovaný učiteľom</strong></p>
                )}
              </div>

              {term.additionalInfo && (
                <p className={styles.additional}><strong>Poznámka:</strong> {term.additionalInfo}</p>
              )}

              {/* Show grade if available */}
              {term.grade && (
                <div className={styles.gradeInfo}>
                  {term.grade.examPoints !== undefined && (
                    <p><strong>Bodov zo skúšky:</strong> {term.grade.examPoints}/100</p>
                  )}
                  {term.grade.finalGrade && (
                    <p><strong>Výsledná známka:</strong> {term.grade.finalGrade}</p>
                  )}
                </div>
              )}

              {/* Student actions */}
              {user?.role?.toLowerCase() === "student" && (
                <div className={styles.actions}>
                  {term.grade ? (
                    <button className={styles.disabledBtn} disabled>
                      Ohodnotené
                    </button>
                  ) : term.isEnrolled ? (
                    <button
                      className={`${styles.actionBtn} ${styles.cancelBtn}`}
                      onClick={() => handleUnenroll(term.termId)}
                      disabled={term.isLocked}
                    >
                      {term.isLocked ? "Už nie je možné odhlásiť sa" : "Odhlásiť sa"}
                    </button>
                  ) : term.availableSpots > 0 ? (
                    <button
                      className={styles.actionBtn}
                      onClick={() => handleEnroll(term.termId)}
                      disabled={term.isLocked}
                    >
                      {term.isLocked ? "Prihlasovanie uzavreté" : "Prihlásiť sa"}
                    </button>
                  ) : (
                    <button className={styles.disabledBtn} disabled>
                      Kapacita naplnená
                    </button>
                  )}
                </div>
              )}

              {/* Teacher info */}
              {user?.role?.toLowerCase() === "teacher" && (
                <div className={styles.teacherInfo}>
                  <p className={styles.status}>
                    Stav: {term.isActive ? "✅ Aktívny" : "🔒 Deaktivovaný"}
                  </p>
                </div>
              )}
            </div>
          );
        })}

        {terms.length === 0 && !isLoading && (
          <p className={styles.noTerms}>Zatiaľ nie sú k dispozícii žiadne termíny.</p>
        )}
      </div>

      <LoadingModal isOpen={isLoading} message="Načítavam termíny..." />
      <ErrorModal
        isOpen={!!error}
        title={error?.title || "Chyba"}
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
        cancelText="Zrušiť"
        type="warning"
      />
    </div>
  );
};
