import React, { useState, useEffect } from "react";
import { X, UserMinus, UserPlus } from "lucide-react";
import styles from "./StudentGroupStudentsModal.module.css";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";
import ErrorModal from "./ErrorModal";

interface Subject {
  subjectId: string;
  name: string;
  code: string;
  credits: number;
}

interface Student {
  studentId: string;
  name: string;
  studentNumber: string;
  currentYearOfStudy: number;
  currentSemester?: string;
  enrolledSubjects?: Subject[];
}

interface StudentGroupStudentsModalProps {
  isOpen: boolean;
  groupId: string;
  groupName: string;
  onClose: () => void;
  onUpdate: () => void;
}

export const StudentGroupStudentsModal: React.FC<StudentGroupStudentsModalProps> = ({
  isOpen,
  groupId,
  groupName,
  onClose,
  onUpdate,
}) => {
  const [studentsInGroup, setStudentsInGroup] = useState<Student[]>([]);
  const [availableStudents, setAvailableStudents] = useState<Student[]>([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState("");
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {},
  });

  useEffect(() => {
    if (isOpen) {
      fetchStudents();
    }
  }, [isOpen, groupId]);

  const fetchStudents = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem("token");

      // Fetch students in group
      const resInGroup = await fetch(
        `http://localhost:8080/admin/student-groups/${groupId}/students`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (resInGroup.ok) {
        const data = await resInGroup.json();
        setStudentsInGroup(data);
      }

      // Fetch available students (not in this group, same program and year)
      const resAvailable = await fetch(
        `http://localhost:8080/admin/student-groups/${groupId}/available-students`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (resAvailable.ok) {
        const data = await resAvailable.json();
        setAvailableStudents(data);
      }
    } catch (err: any) {
      console.error("Failed to fetch students:", err);
      setError(err.message || "Failed to load students");
    } finally {
      setLoading(false);
    }
  };

  const handleRemoveStudent = (studentId: string, studentName: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Odstrániť študenta",
      message: `Naozaj chcete odstrániť študenta "${studentName}" zo skupiny?`,
      onConfirm: async () => {
        setConfirmModal({ ...confirmModal, isOpen: false });
        setLoading(true);
        try {
          const token = localStorage.getItem("token");
          const res = await fetch(
            `http://localhost:8080/admin/student-groups/${groupId}/students/${studentId}`,
            {
              method: "DELETE",
              headers: { Authorization: `Bearer ${token}` },
            }
          );

          if (res.ok) {
            await fetchStudents();
            onUpdate();
          } else {
            const errData = await res.json();
            setError(errData.error || errData.details || "Failed to remove student");
          }
        } catch (err: any) {
          console.error("Failed to remove student:", err);
          setError(err.message || "Network error");
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const handleAddStudent = (studentId: string, studentName: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Pridať študenta",
      message: `Naozaj chcete pridať študenta "${studentName}" do skupiny?`,
      onConfirm: async () => {
        setConfirmModal({ ...confirmModal, isOpen: false });
        setLoading(true);
        try {
          const token = localStorage.getItem("token");
          const res = await fetch(
            `http://localhost:8080/admin/student-groups/${groupId}/students/${studentId}`,
            {
              method: "POST",
              headers: { Authorization: `Bearer ${token}` },
            }
          );

          if (res.ok) {
            await fetchStudents();
            onUpdate();
          } else {
            const errData = await res.json();
            setError(errData.error || errData.details || "Failed to add student");
          }
        } catch (err: any) {
          console.error("Failed to add student:", err);
          setError(err.message || "Network error");
        } finally {
          setLoading(false);
        }
      },
    });
  };

  if (!isOpen) return null;

  return (
    <>
      <div className={styles.modalOverlay} onClick={onClose}>
        <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
          <div className={styles.header}>
            <h2>Študenti v skupine: {groupName}</h2>
            <button className={styles.closeButton} onClick={onClose}>
              <X size={24} />
            </button>
          </div>

          <div className={styles.body}>
            {/* Students in group */}
            <div className={styles.section}>
              <h3>Študenti v skupine ({studentsInGroup.length})</h3>
              {studentsInGroup.length === 0 ? (
                <p className={styles.emptyMessage}>Žiadni študenti v skupine</p>
              ) : (
                <div className={styles.studentList}>
                  {studentsInGroup.map((student) => (
                    <div key={student.studentId} className={styles.studentCard}>
                      <div className={styles.studentInfo}>
                        <div className={styles.studentHeader}>
                          <strong>{student.name}</strong>
                          <span className={styles.studentNumber}>{student.studentNumber}</span>
                        </div>
                        <div className={styles.studentMeta}>
                          <span className={styles.year}>Ročník {student.currentYearOfStudy}</span>
                          {student.currentSemester && (
                            <span className={styles.semester}>{student.currentSemester}</span>
                          )}
                        </div>
                        {student.enrolledSubjects && student.enrolledSubjects.length > 0 && (
                          <div className={styles.subjectsList}>
                            <span className={styles.subjectsLabel}>Predmety:</span>
                            {student.enrolledSubjects.map((subject) => (
                              <span key={subject.subjectId} className={styles.subjectTag}>
                                {subject.code || subject.name} ({subject.credits} kr)
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <button
                        className={styles.removeButton}
                        onClick={() => handleRemoveStudent(student.studentId, student.name)}
                        title="Odstrániť zo skupiny"
                      >
                        <UserMinus size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            {/* Available students to add */}
            <div className={styles.section}>
              <h3>Dostupní študenti ({availableStudents.length})</h3>
              {availableStudents.length === 0 ? (
                <p className={styles.emptyMessage}>
                  Žiadni dostupní študenti (všetci sú už priradení alebo nemajú rovnaký zápis predmetov)
                </p>
              ) : (
                <div className={styles.studentList}>
                  {availableStudents.map((student) => (
                    <div key={student.studentId} className={styles.studentCard}>
                      <div className={styles.studentInfo}>
                        <div className={styles.studentHeader}>
                          <strong>{student.name}</strong>
                          <span className={styles.studentNumber}>{student.studentNumber}</span>
                        </div>
                        <div className={styles.studentMeta}>
                          <span className={styles.year}>Ročník {student.currentYearOfStudy}</span>
                          {student.currentSemester && (
                            <span className={styles.semester}>{student.currentSemester}</span>
                          )}
                        </div>
                        {student.enrolledSubjects && student.enrolledSubjects.length > 0 && (
                          <div className={styles.subjectsList}>
                            <span className={styles.subjectsLabel}>Predmety:</span>
                            {student.enrolledSubjects.map((subject) => (
                              <span key={subject.subjectId} className={styles.subjectTag}>
                                {subject.code || subject.name} ({subject.credits} kr)
                              </span>
                            ))}
                          </div>
                        )}
                      </div>
                      <button
                        className={styles.addButton}
                        onClick={() => handleAddStudent(student.studentId, student.name)}
                        title="Pridať do skupiny"
                      >
                        <UserPlus size={18} />
                      </button>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      </div>

      <LoadingModal isOpen={loading} message="Spracovávam..." />
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        type="warning"
      />
      <ErrorModal
        isOpen={!!error}
        title="Chyba"
        message={error}
        onClose={() => setError("")}
      />
    </>
  );
};
