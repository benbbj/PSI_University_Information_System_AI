import { useEffect, useState } from "react";
import styles from "./RegPageBody.module.css";
import LoadingModal from "./LoadingModal";
import ErrorModal from "./ErrorModal";

import type { EnrollmentPeriod, StudentInfo, Subject } from "../types/enrollment";


export const SubjectsTab = ({ activePeriod, studentInfo }: { activePeriod: EnrollmentPeriod | null; studentInfo: StudentInfo | null }) => {
  const [enrollmentPeriods, setEnrollmentPeriods] = useState<EnrollmentPeriod[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<EnrollmentPeriod | null>(activePeriod || null);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [enrolledSubjects, setEnrolledSubjects] = useState<Set<string>>(new Set());
  const [loading, setLoading] = useState(true);
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Načítavam...");
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorModalData, setErrorModalData] = useState({
    title: "",
    message: "",
    type: "error" as "error" | "warning" | "success",
  });

  const authFetch = async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem("token");
    console.log("authFetch: token present?", !!token, "url=", url);
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    };

    const response = await fetch(url, { ...options, headers, credentials: "include" });
    if (!response.ok) {
      throw new Error(`HTTP ${response.status}: ${response.statusText}`);
    }
    return response.json();
  };

  // When the activePeriod prop changes, update selection
  useEffect(() => {
    const isValidId = (id: any) => typeof id === "string" && /^[0-9a-fA-F-]{36}$/.test(id);
    setEnrollmentPeriods(activePeriod && isValidId(activePeriod.periodId) ? [activePeriod] : []);
    setSelectedPeriod(activePeriod && isValidId(activePeriod.periodId) ? activePeriod : null);
    setLoading(false);
  }, [activePeriod]);

  // Fetch subjects for selected period
  useEffect(() => {
    const isValidId = (id: any) => typeof id === "string" && /^[0-9a-fA-F-]{36}$/.test(id);
    if (!selectedPeriod || !isValidId(selectedPeriod.periodId)) return;

    const fetchSubjects = async () => {
      try {
      console.log("SubjectsTab: fetching subjects for selectedPeriod=", selectedPeriod);
      setLoading(true);
        // include student filters (program/year/faculty) where available
        const qp = new URLSearchParams();
        if (studentInfo?.programId) qp.set("programId", studentInfo.programId);
        if (studentInfo?.currentYearOfStudy) qp.set("yearOfStudy", String(studentInfo.currentYearOfStudy));
        if (studentInfo?.facultyId) qp.set("facultyId", studentInfo.facultyId as string);

        const [subjectsData, enrolledData] = await Promise.all([
          authFetch(
            `http://localhost:8080/api/subject-enrollment-request/period/${selectedPeriod.periodId}/subjects` + (qp.toString() ? `?${qp.toString()}` : "")
          ),
          authFetch("http://localhost:8080/api/subject-enrollment-request/my-subjects"),
        ]);
        
        // Ensure frontend also enforces semester filtering (case-insensitive) so Winter/Summer don't mix
        const sem = selectedPeriod?.semester ? selectedPeriod.semester.toString().toLowerCase() : null;
        if (sem) {
          setSubjects(subjectsData.filter((s: Subject) => (s.semester || "").toString().toLowerCase() === sem));
        } else {
          setSubjects(subjectsData);
        }
        console.log("SubjectsTab: subjectsData=", subjectsData);
        console.log("SubjectsTab: enrolledData=", enrolledData);
        setEnrolledSubjects(new Set(enrolledData.enrolledSubjectIds));
      } catch (err) {
        console.error("Failed to load subjects:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchSubjects();
  }, [selectedPeriod]);

  const handleEnroll = async (subjectId: string) => {
    if (!selectedPeriod || !selectedPeriod.isActive) {
      setErrorModalData({ title: "Zápis nie je aktívny", message: "Tento zápis momentálne nie je aktívny — nemôžete zapisovať predmety.", type: "warning" });
      setShowErrorModal(true);
      return;
    }
    try {
      setLoadingMessage("Zapisujem predmet...");
      setShowLoadingModal(true);

      await authFetch("http://localhost:8080/api/subject-enrollment-request/request", {
        method: "POST",
        body: JSON.stringify({
          subjectId,
          periodId: selectedPeriod?.periodId,
        }),
      });

      setEnrolledSubjects((prev) => new Set(prev).add(subjectId));
      setShowLoadingModal(false);
      setErrorModalData({
        title: "Úspech",
        message: "Predmet bol úspešne zapísaný!",
        type: "success",
      });
      setShowErrorModal(true);
    } catch (err: any) {
      setShowLoadingModal(false);
      setErrorModalData({
        title: "Chyba",
        message: err.message || "Nepodarilo sa zapísať predmet.",
        type: "error",
      });
      setShowErrorModal(true);
    }
  };

  const handleUnenroll = async (subjectId: string) => {
    if (!selectedPeriod || !selectedPeriod.isActive) {
      setErrorModalData({ title: "Zápis nie je aktívny", message: "Tento zápis momentálne nie je aktívny — nemôžete odhlasovať predmety.", type: "warning" });
      setShowErrorModal(true);
      return;
    }
    try {
      setLoadingMessage("Odhlasovanie z predmetu...");
      setShowLoadingModal(true);

      // TODO: Implement unenroll endpoint
      await authFetch(`http://localhost:8080/api/subject-enrollment-request/unenroll/${subjectId}`, {
        method: "DELETE",
      });

      setEnrolledSubjects((prev) => {
        const updated = new Set(prev);
        updated.delete(subjectId);
        return updated;
      });
      setShowLoadingModal(false);
      setErrorModalData({
        title: "Úspech",
        message: "Predmet bol úspešne odhlásený!",
        type: "success",
      });
      setShowErrorModal(true);
    } catch (err: any) {
      setShowLoadingModal(false);
      setErrorModalData({
        title: "Chyba",
        message: err.message || "Nepodarilo sa odhlásiť predmet.",
        type: "error",
      });
      setShowErrorModal(true);
    }
  };

  if (loading && enrollmentPeriods.length === 0) {
    return <div className={styles.card}><p>Načítavam...</p></div>;
  }

  if (enrollmentPeriods.length === 0) {
    return (
      <section className={styles.card}>
        <h2>📘 Zápis predmetov</h2>
        <p style={{color: "#000", textAlign: "center", padding: "2rem"}}>
          ❌ Momentálne nie je otvorený žiadny zápis predmetov.
        </p>
      </section>
    );
  }

  return (
    <section className={styles.card}>
      <h2>📘 Zápis predmetov</h2>

      {enrollmentPeriods.length > 1 && (
        <div className={styles.compactSelects}>
          <div className={styles.field}>
            <label>Obdobie zápisu:</label>
            <select
              value={selectedPeriod?.periodId || ""}
              onChange={(e) => {
                const period = enrollmentPeriods.find((p) => p.periodId === e.target.value);
                setSelectedPeriod(period || null);
              }}
            >
              {enrollmentPeriods.map((p) => (
                <option key={p.periodId} value={p.periodId}>
                  {p.name} ({p.academicYear})
                </option>
              ))}
            </select>
          </div>
        </div>
      )}

      {selectedPeriod && (
        <div style={{marginBottom: "1rem", padding: "0.5rem", background: "#f0f0f0", borderRadius: "4px"}}>
          <p style={{margin: 0, color: "#000"}}>
            <strong>Obdobie:</strong> {selectedPeriod.name}<br/>
            <strong>Akademický rok:</strong> {selectedPeriod.academicYear}<br/>
            <strong>Semester:</strong> {selectedPeriod.semester === "Winter" ? "Zimný" : "Letný"}<br/>
            {selectedPeriod.program && <><strong>Odbor:</strong> {selectedPeriod.program.name}<br/></>}
            {selectedPeriod.yearOfStudy && <><strong>Ročník:</strong> {selectedPeriod.yearOfStudy}<br/></>}
            <strong>Trvanie:</strong> {selectedPeriod?.startDate ? new Date(selectedPeriod.startDate).toLocaleDateString("sk-SK") : "-"} - {selectedPeriod?.endDate ? new Date(selectedPeriod.endDate).toLocaleDateString("sk-SK") : "-"}
          </p>
        </div>
      )}

      {loading ? (
        <p>Načítavam predmety...</p>
      ) : subjects.length > 0 ? (
        <div className={styles.courseList}>
          {subjects.map((subject) => {
            const isEnrolled = enrolledSubjects.has(subject.subjectId);
            const editable = !!(selectedPeriod && selectedPeriod.isActive);

            return (
              <div key={subject.subjectId} className={styles.courseRow}>
                <div className={styles.courseInfo}>
                  <span className={styles.courseName}>
                    {subject.code} - {subject.name}
                  </span>
                  <span className={styles.credits}>{subject.credits} kr.</span>
                </div>

                <button
                  className={`${styles.buttonSmall} ${isEnrolled ? styles.removeBtn : styles.addBtn} ${!editable ? styles.buttonDisabled : ''}`}
                  onClick={() => {
                    if (!editable) return;
                    return isEnrolled ? handleUnenroll(subject.subjectId) : handleEnroll(subject.subjectId);
                  }}
                  disabled={!editable}
                  title={!editable ? 'Zápis nie je aktívny pre tento typ zápisu' : ''}
                >
                  {isEnrolled ? "Odhlásiť sa" : "Zápisať sa"}
                </button>
              </div>
            );
          })}
        </div>
      ) : (
        <p style={{color: "#000", textAlign: "center"}}>❌ Žiadne predmety pre toto obdobie zápisu.</p>
      )}

      {showLoadingModal && <LoadingModal isOpen={showLoadingModal} message={loadingMessage} />}
      {showErrorModal && (
        <ErrorModal
          isOpen={showErrorModal}
          title={errorModalData.title}
          message={errorModalData.message}
          type={errorModalData.type}
          onClose={() => setShowErrorModal(false)}
        />
      )}
    </section>
  );
};
