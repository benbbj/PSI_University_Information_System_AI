import React from "react";
import styles from "./ProgramDetailsModal.module.css";
import { BookOpen, User, Users, X } from "lucide-react";
import type { Course } from "../types/Subject";
import type { Student } from "../types/User";

interface ProgramDetailsModalProps {
  program: {
    id: string;
    name: string;
    faculty: string;
    leadingTeacher: { name: string } | null;
    studyType: string;
    durationYears: number;
    info?: string;
    years: Array<{
      year: number;
      semesters: Array<{
        sem: string;
        courses: Course[];
      }>;
    }>;
    students: Student[];
  };
  onClose: () => void;
}

export const ProgramDetailsModal: React.FC<ProgramDetailsModalProps> = ({
  program,
  onClose,
}) => {
  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div>
            <h2>{program.name}</h2>
            <p className={styles.subtitle}>
              {program.faculty} • {program.studyType} ({program.durationYears} roky)
            </p>
          </div>
          <button className={styles.closeBtn} onClick={onClose}>
            <X />
          </button>
        </div>

        <div className={styles.content}>
          {/* Program Info */}
          <div className={styles.infoSection}>
            <div className={styles.infoItem}>
              <strong>Vedúci odboru:</strong>
              <span>{program.leadingTeacher?.name || "Neuvedený"}</span>
            </div>
            {program.info && (
              <div className={styles.infoItem}>
                <strong>Popis:</strong>
                <span>{program.info}</span>
              </div>
            )}
          </div>

          {/* Years and Semesters */}
          <div className={styles.yearsSection}>
            <h3>📚 Študijný plán</h3>
            {program.years.length > 0 ? (
              program.years.map((y) => (
                <div key={y.year} className={styles.yearBlock}>
                  <h4>Rok {y.year}</h4>
                  <div className={styles.semesterGrid}>
                    {y.semesters.map((s) => (
                      <div key={s.sem} className={styles.semesterCard}>
                        <h5>{s.sem} semester</h5>
                        <ul className={styles.courseList}>
                          {s.courses.map((c) => (
                            <li key={c.id}>
                              <BookOpen size={14} />
                              <span>{c.name}</span>
                              <span className={styles.credits}>{c.credits} kr.</span>
                            </li>
                          ))}
                        </ul>
                      </div>
                    ))}
                  </div>
                </div>
              ))
            ) : (
              <p className={styles.empty}>Žiadne predmety</p>
            )}
          </div>

          {/* Students */}
          <div className={styles.studentsSection}>
            <h3>
              <Users size={20} /> Zapísaní študenti ({program.students.length})
            </h3>
            {program.students.length > 0 ? (
              <ul className={styles.studentList}>
                {program.students.map((s) => (
                  <li key={s.studentId}>
                    <User size={14} />
                    <span>{s.user.username}</span>
                    <span className={styles.studentNumber}>{s.studentNumber}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <p className={styles.empty}>Žiadni študenti</p>
            )}
          </div>
        </div>
      </div>
    </div>
  );
};
