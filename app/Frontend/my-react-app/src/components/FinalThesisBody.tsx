import React, { useState } from "react";
import styles from "./FinalThesisBody.module.css";
import type { MyThesis } from "../types/Thesis";
import type { ThesisTheme } from "../types/Thesis";
interface FinalThesisBodyProps {
  availableThemes: ThesisTheme[];
  myThesis?: MyThesis;
}

export const FinalThesisBody: React.FC<FinalThesisBodyProps> = ({ availableThemes, myThesis }) => {
  const [activeTab, setActiveTab] = useState<"available" | "my">("available");
  const [searchTerm, setSearchTerm] = useState("");
  const [facultyFilter, setFacultyFilter] = useState<string>("All");
  const [teacherFilter, setTeacherFilter] = useState<string>("All");
  const [fieldFilter, setFieldFilter] = useState<string>("All");

  const faculties = Array.from(new Set(availableThemes.map(t => t.faculty).filter(Boolean)));
  const teachers = Array.from(new Set(availableThemes.map(t => t.teacher).filter(Boolean)));
  const fields = Array.from(new Set(availableThemes.map(t => t.field).filter(Boolean)));

  const filteredThemes = availableThemes.filter(theme => {
    const matchesSearch =
      theme.title.toLowerCase().includes(searchTerm.toLowerCase()) ||
      theme.teacher.toLowerCase().includes(searchTerm.toLowerCase()) ||
      (theme.field && theme.field.toLowerCase().includes(searchTerm.toLowerCase()));
    const matchesFaculty = facultyFilter === "All" || theme.faculty === facultyFilter;
    const matchesTeacher = teacherFilter === "All" || theme.teacher === teacherFilter;
    const matchesField = fieldFilter === "All" || theme.field === fieldFilter;
    return matchesSearch && matchesFaculty && matchesTeacher && matchesField;
  });

  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Záverečná Práca</h2>

      <div className={styles.tabs}>
        <button
          className={`${styles.tab} ${activeTab === "available" ? styles.activeTab : ""}`}
          onClick={() => setActiveTab("available")}
        >
          Dostupné témy
        </button>
        <button
          className={`${styles.tab} ${activeTab === "my" ? styles.activeTab : ""}`}
          onClick={() => setActiveTab("my")}
        >
          Moja téma
        </button>
      </div>

      {/* Dostupné témy */}
      {activeTab === "available" && (
        <div className={styles.tabContent}>
          <div className={styles.filters}>
            <input
              type="text"
              placeholder="Vyhľadaj tému..."
              value={searchTerm}
              onChange={e => setSearchTerm(e.target.value)}
              className={styles.searchInput}
            />
            <select value={facultyFilter} onChange={e => setFacultyFilter(e.target.value)}>
              <option value="All">Všetky fakulty</option>
              {faculties.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
            <select value={teacherFilter} onChange={e => setTeacherFilter(e.target.value)}>
              <option value="All">Všetci vedúci</option>
              {teachers.map(t => <option key={t} value={t}>{t}</option>)}
            </select>
            <select value={fieldFilter} onChange={e => setFieldFilter(e.target.value)}>
              <option value="All">Všetky odbory</option>
              {fields.map(f => <option key={f} value={f}>{f}</option>)}
            </select>
          </div>

          <div className={styles.themesGrid}>
            {filteredThemes.map((theme, index) => (
              <div key={index} className={styles.themeCard}>
                <h3 className={styles.themeTitle}>{theme.title}</h3>
                <p className={styles.themeDesc}>{theme.description}</p>
                <p className={styles.themeTeacher}><strong>Vedúci:</strong> {theme.teacher}</p>
                {theme.faculty && <p><strong>Fakulta:</strong> {theme.faculty}</p>}
                {theme.field && <p><strong>Odbor:</strong> {theme.field}</p>}
                {theme.credits && <p><strong>Kredity:</strong> {theme.credits}</p>}
                {theme.requirements && (
                  <p><strong>Požiadavky:</strong> {theme.requirements.join(", ")}</p>
                )}
                <button className={styles.applyBtn}>Prihlásiť sa</button>
              </div>
            ))}
            {filteredThemes.length === 0 && (
              <p>Žiadne témy nevyhovujú vyhľadávaniu alebo filtrám.</p>
            )}
          </div>
        </div>
      )}

      {/* Moja téma */}
      {activeTab === "my" && (
        <div className={styles.tabContent}>
          {myThesis ? (
            <div className={styles.myThesisCard}>
              <h3>{myThesis.title}</h3>
              {myThesis.subtitle && <p><strong>Podnázov:</strong> {myThesis.subtitle}</p>}
              {myThesis.type && <p><strong>Druh:</strong> {myThesis.type}</p>}
              <p><strong>Vedúci:</strong> {myThesis.teacher}</p>
              {myThesis.opponent && <p><strong>Oponent:</strong> {myThesis.opponent}</p>}
              {myThesis.consultant && <p><strong>Konzultant:</strong> {myThesis.consultant}</p>}
              {myThesis.department && <p><strong>Školiace pracovisko:</strong> {myThesis.department}</p>}
              {myThesis.languagePrimary && (
                <p><strong>Primárny jazyk:</strong> {myThesis.languagePrimary}</p>
              )}
              {myThesis.languageSecondary && (
                <p><strong>Sekundárny jazyk:</strong> {myThesis.languageSecondary}</p>
              )}
              {myThesis.keywords && (
                <p><strong>Kľúčové slová:</strong> {myThesis.keywords.join(", ")}</p>
              )}
              {myThesis.instructions && (
                <p><strong>Pokyny na vypracovanie:</strong> {myThesis.instructions}</p>
              )}
              {myThesis.additionalInfo && (
                <p><strong>Doplňujúce informácie:</strong> {myThesis.additionalInfo}</p>
              )}
              {myThesis.abstract && (
                <p><strong>Abstrakt:</strong> {myThesis.abstract}</p>
              )}
              {myThesis.originalityCheckDate && (
                <p><strong>Dátum kontroly originality:</strong> {myThesis.originalityCheckDate}</p>
              )}
              {myThesis.originalityScore && (
                <p><strong>Výsledok kontroly originality:</strong> {myThesis.originalityScore}</p>
              )}
              {myThesis.originalityLink && (
                <p><strong>Protokol o kontrole originality:</strong>{" "}
                  <a href={myThesis.originalityLink} target="_blank" rel="noopener noreferrer">
                    Otvoriť protokol
                  </a>
                </p>
              )}
              <p>
                <strong>Status:</strong>{" "}
                <span className={`${styles.statusBadge} ${styles[myThesis.status.replace(" ", "")]}`}>
                  {myThesis.status}
                </span>
              </p>
              {myThesis.deadline && <p><strong>Deadline:</strong> {myThesis.deadline}</p>}
            </div>
          ) : (
            <p>Zatiaľ nemáš pridelenú tému.</p>
          )}
        </div>
      )}
    </div>
  );
};
