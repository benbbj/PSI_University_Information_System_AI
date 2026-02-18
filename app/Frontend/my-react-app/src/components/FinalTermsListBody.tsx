import { useNavigate, useParams } from "react-router-dom";
import styles from "./FinalTermsListBody.module.css";
import { useState, useEffect } from "react";
import ConfirmModal from "./ConfirmModal";
import ErrorModal from "./ErrorModal";
import LoadingModal from "./LoadingModal";

interface FinalTermsListBodyProps {
  lecturer: string;
}

interface FinalExamTerm {
  termId: string;
  examDate: string;
  startTime: string;
  endTime: string;
  capacity: number;
  additionalInfo?: string;
  isActive: boolean;
  enrolledCount: number;
  availableSpots: number;
  subject: {
    subjectId: string;
    name: string;
    code: string;
    examPercent?: string; // e.g. "60" or "70"
    zapocetPercent?: string; // e.g. "40" or "30"
  };
  teacher: {
    teacherId: string;
    name: string;
  };
  room?: {
    roomId: string;
    name: string;
  };
}

interface EnrolledStudent {
  enrollmentId: string;
  student: {
    studentId: string;
    name: string;
    email: string;
  };
  enrolledAt: string;
  status: string;
  grade?: {
    examPoints?: number;
    finalGrade?: string;
    finalPoints?: number;
  };
}

interface StudentGrade {
  studentId: string;
  studentName: string;
  examPoints?: number; // Changed from examGrade to examPoints (0-100 numeric)
}

export const FinalTermsListBody: React.FC<FinalTermsListBodyProps> = () => {
  const { subjectId } = useParams();
  const navigate = useNavigate();

  const [terms, setTerms] = useState<FinalExamTerm[]>([]);
  const [subjectName, setSubjectName] = useState("");
  
  // Modal states for students and grading
  const [showStudentsModal, setShowStudentsModal] = useState(false);
  const [showGradingModal, setShowGradingModal] = useState(false);
  const [selectedTerm, setSelectedTerm] = useState<FinalExamTerm | null>(null);
  const [enrolledStudents, setEnrolledStudents] = useState<EnrolledStudent[]>([]);
  const [studentGrades, setStudentGrades] = useState<StudentGrade[]>([]);
  const [loadingStudents, setLoadingStudents] = useState(false);

  // Modal states for confirmations and messages
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [modalTitle, setModalTitle] = useState("");
  const [modalMessage, setModalMessage] = useState("");
  const [modalType, setModalType] = useState<"danger" | "warning" | "info" | "error" | "success">("warning");
  const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null);

  useEffect(() => {
    fetchTerms();
  }, [subjectId]);

  const fetchTerms = async () => {
    try {
      setShowLoadingModal(true);
      const token = localStorage.getItem("token");

      // Fetch exam terms for this subject
      const response = await fetch(
        `http://localhost:8080/admin/final-exam-terms/subject/${subjectId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (response.ok) {
        const data = await response.json();
        console.log("Fetched exam terms:", data);
        setTerms(data);
        
        if (data.length > 0) {
          setSubjectName(data[0].subject.name);
        }
      } else {
        setModalType("error");
        setModalMessage(`Chyba pri načítavaní termínov: HTTP ${response.status}`);
        setShowErrorModal(true);
      }

      setShowLoadingModal(false);
    } catch (error) {
      console.error("Error fetching terms:", error);
      setShowLoadingModal(false);
      setModalType("error");
      setModalMessage("Chyba pri načítavaní termínov. Skontrolujte pripojenie k serveru.");
      setShowErrorModal(true);
    }
  };

  const handleDelete = async (termId: string) => {
    setModalTitle("Odstrániť termín");
    setModalType("danger");
    setModalMessage("Naozaj chcete odstrániť tento termín? Táto akcia je nevratná.");
    setConfirmAction(() => async () => {
      try {
        setShowConfirmModal(false);
        setShowLoadingModal(true);
        const token = localStorage.getItem("token");

        const response = await fetch(
          `http://localhost:8080/admin/final-exam-terms/${termId}`,
          {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          }
        );

        setShowLoadingModal(false);

        if (response.ok) {
          setTerms((prev) => prev.filter((t) => t.termId !== termId));
          setModalType("success");
          setModalMessage("Termín bol úspešne odstránený");
          setShowErrorModal(true);
        } else {
          const error = await response.json();
          setModalType("error");
          setModalMessage(`Chyba pri odstraňovaní termínu: ${error.error || "Neznáma chyba"}`);
          setShowErrorModal(true);
        }
      } catch (error) {
        console.error("Error deleting term:", error);
        setShowLoadingModal(false);
        setModalType("error");
        setModalMessage("Chyba pri odstraňovaní termínu");
        setShowErrorModal(true);
      }
    });
    setShowConfirmModal(true);
  };

  const handleToggleActive = async (termId: string, currentStatus: boolean) => {
    const action = currentStatus ? "deaktivovať" : "aktivovať";
    setModalTitle(currentStatus ? "Deaktivovať termín" : "Aktivovať termín");
    setModalType(currentStatus ? "warning" : "info");
    setModalMessage(`Naozaj chcete ${action} tento termín?`);
    setConfirmAction(() => async () => {
      try {
        setShowConfirmModal(false);
        setShowLoadingModal(true);
        const token = localStorage.getItem("token");
        const endpoint = currentStatus 
          ? `http://localhost:8080/admin/final-exam-terms/${termId}/deactivate`
          : `http://localhost:8080/admin/final-exam-terms/${termId}/activate`;

        const response = await fetch(endpoint, {
          method: "PUT",
          headers: { Authorization: `Bearer ${token}` },
        });

        setShowLoadingModal(false);

        if (response.ok) {
          fetchTerms();
          setModalType("success");
          setModalMessage(`Termín bol ${currentStatus ? "deaktivovaný" : "aktivovaný"}`);
          setShowErrorModal(true);
        } else {
          const error = await response.json();
          setModalType("error");
          setModalMessage(`Chyba: ${error.error || "Neznáma chyba"}`);
          setShowErrorModal(true);
        }
      } catch (error) {
        console.error("Error toggling term status:", error);
        setShowLoadingModal(false);
        setModalType("error");
        setModalMessage("Chyba pri zmene stavu termínu");
        setShowErrorModal(true);
      }
    });
    setShowConfirmModal(true);
  };

  const handleViewStudents = async (term: FinalExamTerm) => {
    setSelectedTerm(term);
    setLoadingStudents(true);
    setShowStudentsModal(true);

    try {
      const token = localStorage.getItem("token");
      
      // Fetch enrolled students
      const enrollmentResponse = await fetch(
        `http://localhost:8080/admin/final-exam-enrollments/term/${term.termId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (enrollmentResponse.ok) {
        const enrolledData = await enrollmentResponse.json();
        
        // Fetch grades for the subject
        const gradesResponse = await fetch(
          `http://localhost:8080/admin/grades/subject/${term.subject.subjectId}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        
        const grades = gradesResponse.ok ? await gradesResponse.json() : [];
        
        // Merge enrollment data with grades
        const studentsWithGrades = enrolledData.map((enrollment: any) => {
          const studentGrade = grades.find(
            (g: any) => g.student?.studentId === enrollment.student.studentId
          );
          
          return {
            ...enrollment,
            grade: studentGrade ? {
              examPoints: studentGrade.examPoints,
              finalGrade: studentGrade.finalGrade,
              finalPoints: studentGrade.finalPoints
            } : undefined
          };
        });
        
        setEnrolledStudents(studentsWithGrades);
      } else {
        console.error("Failed to fetch students");
        setEnrolledStudents([]);
        setShowStudentsModal(false);
        setModalType("error");
        setModalMessage("Nepodarilo sa načítať zoznam študentov");
        setShowErrorModal(true);
      }
    } catch (error) {
      console.error("Error fetching students:", error);
      setEnrolledStudents([]);
      setShowStudentsModal(false);
      setModalType("error");
      setModalMessage("Chyba pri načítavaní študentov");
      setShowErrorModal(true);
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleGradeStudents = async (term: FinalExamTerm) => {
    setSelectedTerm(term);
    setLoadingStudents(true);
    setShowGradingModal(true);

    try {
      const token = localStorage.getItem("token");
      
      // Fetch enrolled students
      const enrollmentResponse = await fetch(
        `http://localhost:8080/admin/final-exam-enrollments/term/${term.termId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (enrollmentResponse.ok) {
        const enrolledData: EnrolledStudent[] = await enrollmentResponse.json();
        
        console.log("📋 Enrolled students:", enrolledData);
        
        // Fetch existing grades for the subject
        const gradesResponse = await fetch(
          `http://localhost:8080/admin/grades/subject/${term.subject.subjectId}`,
          {
            headers: { Authorization: `Bearer ${token}` },
          }
        );
        
        const existingGrades = gradesResponse.ok ? await gradesResponse.json() : [];
        
        console.log("📊 Existing grades from DB:", existingGrades);
        
        // Map students with their existing exam grades
        const gradesData = enrolledData.map(enrollment => {
          const existingGrade = existingGrades.find(
            (g: any) => g.student?.studentId === enrollment.student.studentId
          );
          
          console.log(`👤 ${enrollment.student.name} -> Grade:`, existingGrade);
          
          return {
            studentId: enrollment.student.studentId,
            studentName: enrollment.student.name,
            examPoints: existingGrade?.examPoints, // Load existing grade if available
          };
        });
        
        console.log("✅ Final gradesData to display:", gradesData);
        
        setStudentGrades(gradesData);
      }
    } catch (error) {
      console.error("Error fetching students for grading:", error);
    } finally {
      setLoadingStudents(false);
    }
  };

  const handleGradeChange = (studentId: string, points: string) => {
    const numericValue = points === "" ? undefined : parseInt(points);
    
    // Validate against max exam points if available
    if (numericValue !== undefined && selectedTerm?.subject.examPercent) {
      const maxExamPoints = parseInt(selectedTerm.subject.examPercent);
      if (numericValue > maxExamPoints) {
        return; // Don't update if exceeds max
      }
    }
    
    setStudentGrades(prev =>
      prev.map(sg =>
        sg.studentId === studentId ? { ...sg, examPoints: numericValue } : sg
      )
    );
  };

  const handleSubmitGrades = async () => {
    if (!selectedTerm) return;

    const gradesToSubmit = studentGrades.filter(sg => sg.examPoints !== undefined && sg.examPoints >= 0);

    if (gradesToSubmit.length === 0) {
      setModalType("warning");
      setModalMessage("Prosím zadajte aspoň jednu známku");
      setShowErrorModal(true);
      return;
    }

    try {
      setShowGradingModal(false);
      setShowLoadingModal(true);
      const token = localStorage.getItem("token");

      // Submit grades for each student
      for (const gradeData of gradesToSubmit) {
        const payload = {
          studentId: gradeData.studentId,
          subjectId: selectedTerm.subject.subjectId,
          examPoints: gradeData.examPoints, // Changed from examGrade to examPoints
          examTermId: selectedTerm.termId,
          teacherId: selectedTerm.teacher.teacherId, // Add teacherId
        };

        await fetch("http://localhost:8080/admin/grades/exam", {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        });
      }

      setShowLoadingModal(false);
      setModalType("success");
      setModalMessage(`✅ Úspešne uložené ${gradesToSubmit.length} známok`);
      setShowErrorModal(true);
      setStudentGrades([]);
      
      // Refresh the students list if modal is open
      if (showStudentsModal && selectedTerm) {
        await handleViewStudents(selectedTerm);
      }
    } catch (error) {
      console.error("Error submitting grades:", error);
      setShowLoadingModal(false);
      setModalType("error");
      setModalMessage("Chyba pri ukladaní známok");
      setShowErrorModal(true);
    }
  };

  return (
    <div className={styles.container}>
      <h2>📋 Termíny skúšok</h2>
      {subjectName && <h3>{subjectName}</h3>}

      {terms.length === 0 ? (
        <div>
          <p>Žiadne aktívne termíny pre tento predmet.</p>
          <button
            className={styles.addButton}
            onClick={() => navigate(`/add-term/${subjectId}`)}
          >
            ➕ Vytvoriť prvý termín
          </button>
        </div>
      ) : (
        <div className={styles.termList}>
          {terms.map((term) => (
            <div
              key={term.termId}
              className={`${styles.termCard} ${!term.isActive ? styles.inactive : ""}`}
            >
              <div className={styles.termHeader}>
                <h4>📅 {term.examDate}</h4>
                {!term.isActive && (
                  <span className={styles.inactiveBadge}>Neaktívny</span>
                )}
              </div>

              <div className={styles.termInfo}>
                <p>
                  <strong>Čas:</strong> {term.startTime} - {term.endTime}
                </p>
                {term.room && (
                  <p>
                    <strong>Miestnosť:</strong> {term.room.name}
                  </p>
                )}
                <p>
                  <strong>Kapacita:</strong> {term.enrolledCount} / {term.capacity}
                </p>
                <p>
                  <strong>Voľné miesta:</strong> {term.availableSpots}
                </p>
                {term.additionalInfo && (
                  <p className={styles.additionalInfo}>
                    <strong>Poznámka:</strong> {term.additionalInfo}
                  </p>
                )}
              </div>

              <div className={styles.actions}>
                <button
                  className={styles.viewStudentsBtn}
                  onClick={() => handleViewStudents(term)}
                >
                  👥 Prihlásení študenti ({term.enrolledCount})
                </button>
                
                {term.isActive ? (
                  <button
                    className={styles.deactivateBtn}
                    onClick={() => handleToggleActive(term.termId, true)}
                  >
                    🔒 Deaktivovať
                  </button>
                ) : (
                  <>
                    <button
                      className={styles.activateBtn}
                      onClick={() => handleToggleActive(term.termId, false)}
                    >
                      � Aktivovať
                    </button>
                    <button
                      className={styles.gradeBtn}
                      onClick={() => handleGradeStudents(term)}
                    >
                      📝 Hodnotiť študentov
                    </button>
                  </>
                )}
                
                <button
                  className={styles.deleteBtn}
                  onClick={() => handleDelete(term.termId)}
                >
                  🗑️ Vymazať
                </button>
              </div>
            </div>
          ))}
        </div>
      )}

      <div className={styles.buttonGroup}>
        <button
          className={styles.addButton}
          onClick={() => navigate(`/add-term/${subjectId}`)}
        >
          ➕ Pridať ďalší termín
        </button>
        <button
          className={styles.backButton}
          onClick={() => navigate("/courses-and-schedule")}
        >
          ← Späť na predmety
        </button>
      </div>

      {/* Students List Modal */}
      {showStudentsModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>👥 Prihlásení študenti</h3>
            {selectedTerm && (
              <p className={styles.modalSubtitle}>
                Termín: {selectedTerm.examDate} | {selectedTerm.startTime} - {selectedTerm.endTime}
              </p>
            )}
            
            {loadingStudents ? (
              <p>Načítavam študentov...</p>
            ) : enrolledStudents.length === 0 ? (
              <p>Žiadni prihlásení študenti</p>
            ) : (
              <div className={styles.studentsList}>
                {enrolledStudents.map((enrollment, index) => (
                  <div key={enrollment.enrollmentId} className={styles.studentItem}>
                    <span className={styles.studentNumber}>{index + 1}.</span>
                    <div className={styles.studentInfo}>
                      <strong>{enrollment.student.name}</strong>
                      <span className={styles.studentEmail}>{enrollment.student.email}</span>
                    </div>
                    {enrollment.grade ? (
                      <div className={styles.gradeDisplay}>
                        {enrollment.grade.examPoints !== undefined && (
                          <span className={styles.examPoints}>
                            Skúška: {enrollment.grade.examPoints}b
                          </span>
                        )}
                        {enrollment.grade.finalGrade && (
                          <span className={styles.finalGrade}>
                            Známka: {enrollment.grade.finalGrade}
                          </span>
                        )}
                        {enrollment.grade.finalPoints !== undefined && (
                          <span className={styles.totalPoints}>
                            Spolu: {enrollment.grade.finalPoints}b
                          </span>
                        )}
                      </div>
                    ) : (
                      <span className={`${styles.statusBadge} ${styles.notGraded}`}>
                        Neohodnotené
                      </span>
                    )}
                  </div>
                ))}
              </div>
            )}
            
            <button
              className={styles.closeModalBtn}
              onClick={() => setShowStudentsModal(false)}
            >
              Zavrieť
            </button>
          </div>
        </div>
      )}

      {/* Grading Modal */}
      {showGradingModal && (
        <div className={styles.modalOverlay}>
          <div className={styles.modal}>
            <h3>📝 Hodnotiť študentov</h3>
            {selectedTerm && (
              <>
                <p className={styles.modalSubtitle}>
                  Predmet: {selectedTerm.subject.name} | Termín: {selectedTerm.examDate}
                </p>
                {selectedTerm.subject.examPercent && (
                  <p className={styles.pointsInfo}>
                    💡 Zápočet: {selectedTerm.subject.zapocetPercent || "0"} bodov | 
                    Skúška: max {selectedTerm.subject.examPercent} bodov
                  </p>
                )}
              </>
            )}
            
            {loadingStudents ? (
              <p>Načítavam študentov...</p>
            ) : studentGrades.length === 0 ? (
              <p>Žiadni študenti na hodnotenie</p>
            ) : (
              <div className={styles.gradingList}>
                {studentGrades.map((gradeData) => {
                  const maxExamPoints = selectedTerm?.subject.examPercent 
                    ? parseInt(selectedTerm.subject.examPercent) 
                    : 100;
                  const hasGrade = gradeData.examPoints !== undefined;
                  
                  return (
                    <div key={gradeData.studentId} className={`${styles.gradeItem} ${hasGrade ? styles.hasGrade : ''}`}>
                      <div className={styles.studentNameSection}>
                        <label>{gradeData.studentName}</label>
                        {hasGrade && (
                          <div className={styles.currentGradeInfo}>
                            <span className={styles.currentGradeLabel}>Aktuálne body:</span>
                            <span className={styles.currentGradeValue}>{gradeData.examPoints}/{maxExamPoints}</span>
                          </div>
                        )}
                      </div>
                      <div className={styles.gradeInputSection}>
                        <input
                          type="number"
                          min="0"
                          max={maxExamPoints}
                          placeholder={hasGrade ? "Zmeniť body" : `Body (0-${maxExamPoints})`}
                          value={gradeData.examPoints ?? ""}
                          onChange={(e) => handleGradeChange(gradeData.studentId, e.target.value)}
                          className={`${styles.gradeInput} ${hasGrade ? styles.hasExistingGrade : ''}`}
                        />
                        {hasGrade && <span className={styles.updateIcon}>✏️</span>}
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
            
            <div className={styles.modalButtons}>
              <button
                className={styles.submitGradesBtn}
                onClick={handleSubmitGrades}
                disabled={loadingStudents}
              >
                💾 Uložiť známky
              </button>
              <button
                className={styles.cancelBtn}
                onClick={() => {
                  setShowGradingModal(false);
                  setStudentGrades([]);
                }}
              >
                Zrušiť
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Modals */}
      <LoadingModal isOpen={showLoadingModal} message="Načítavam..." />
      
      <ErrorModal
        isOpen={showErrorModal}
        message={modalMessage}
        onClose={() => setShowErrorModal(false)}
        type={modalType as "error" | "warning" | "success"}
      />
      
      <ConfirmModal
        isOpen={showConfirmModal}
        title={modalTitle}
        message={modalMessage}
        onConfirm={() => {
          if (confirmAction) {
            confirmAction();
          }
        }}
        onCancel={() => setShowConfirmModal(false)}
        type={modalType as "danger" | "warning" | "info"}
      />
    </div>
  );
};
