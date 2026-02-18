import React, { useState } from "react";
import styles from "./TeacherSelectionModal.module.css";
import type { Teacher } from "../types/User";

interface TeacherSelectionModalProps {
  teachers: Teacher[];
  loadingTeachers: boolean;
  onSelectTeacher: (teacher: Teacher) => void;
  onClose: () => void;
}

export const TeacherSelectionModal: React.FC<TeacherSelectionModalProps> = ({
  teachers,
  loadingTeachers,
  onSelectTeacher,
  onClose,
}) => {
  const [filter, setFilter] = useState({
    name: "",
    faculty: "",
  });

  const filteredTeachers = teachers.filter(
    (t) =>
      (!filter.name ||
        t.name.toLowerCase().includes(filter.name.toLowerCase())) &&
      (!filter.faculty || t.faculty?.facultyId === filter.faculty)
  );

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <h3>Vyber učiteľa</h3>
          <button className={styles.closeBtn} onClick={onClose}>
            ✕
          </button>
        </div>

        <div className={styles.filters}>
          <input
            className={styles.searchInput}
            placeholder="Hľadaj podľa mena..."
            value={filter.name}
            onChange={(e) => setFilter({ ...filter, name: e.target.value })}
          />
          <select
            className={styles.facultySelect}
            value={filter.faculty}
            onChange={(e) => setFilter({ ...filter, faculty: e.target.value })}
          >
            <option value="">Všetky fakulty</option>
            {[...new Set(teachers.map((t) => t.faculty?.facultyId || ""))]
              .filter(Boolean)
              .map((fId) => {
                const faculty = teachers.find(
                  (t) => t.faculty?.facultyId === fId
                )?.faculty;
                return (
                  <option key={fId} value={fId}>
                    {faculty?.name || fId}
                  </option>
                );
              })}
          </select>
        </div>

        {loadingTeachers ? (
          <div className={styles.loading}>Načítavam učiteľov...</div>
        ) : (
          <div className={styles.teacherList}>
            {filteredTeachers.length > 0 ? (
              filteredTeachers.map((t) => (
                <div
                  key={t.teacherId}
                  className={styles.teacherItem}
                  onClick={() => onSelectTeacher(t)}
                >
                  <div className={styles.teacherName}>{t.name}</div>
                  <div className={styles.teacherFaculty}>
                    {t.faculty?.name || "N/A"}
                  </div>
                </div>
              ))
            ) : (
              <div className={styles.noResults}>Žiadni učitelia nenájdení</div>
            )}
          </div>
        )}
      </div>
    </div>
  );
};
