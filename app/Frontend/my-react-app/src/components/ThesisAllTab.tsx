import React from "react";
import styles from "./ThesisBody.module.css";
import type { Thesis } from "../types/Thesis";


export const ThesisAllTab: React.FC<{ theses: Thesis[] }> = ({ theses }) => (
  <div className={styles.thesisGrid}>
    {theses.map((t) => (
      <div key={t.id} className={styles.thesisCard}>
        <h3>{t.title}</h3>
        <p><strong>Druh:</strong> {t.type}</p>
        <p><strong>Vedúci:</strong> {t.supervisor}</p>
        <p><strong>Stav:</strong> <span className={styles[t.status.toLowerCase()]}>{t.status}</span></p>
        {t.assignedStudent && <p><strong>Študent:</strong> {t.assignedStudent}</p>}
        <p className={styles.desc}>{t.description}</p>
      </div>
    ))}
  </div>
);
