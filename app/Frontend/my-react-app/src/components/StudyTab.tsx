import { useEffect, useState } from "react";
import styles from "./RegPageBody.module.css";
import LoadingModal from "./LoadingModal";
import ErrorModal from "./ErrorModal";


// YearConfirmation type imported from shared types

import type { EnrollmentPeriod, StudentInfo, YearConfirmation } from "../types/enrollment";

export const StudyTab = ({ activePeriod, studentInfo }: { activePeriod: EnrollmentPeriod | null; studentInfo: StudentInfo | null }) => {
  const [periods, setPeriods] = useState<EnrollmentPeriod[]>(activePeriod ? [activePeriod] : []);
  const [confirmations, setConfirmations] = useState<YearConfirmation[]>([]);
  const [student, setStudent] = useState<{ currentYearOfStudy: number; currentSemester: string } | null>(null);
  const [selectedPeriod, setSelectedPeriod] = useState<EnrollmentPeriod | null>(activePeriod || null);
  const [loading, setLoading] = useState(true);
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorMessage, setErrorMessage] = useState("");

  const authFetch = async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem("token");
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    };

    const response = await fetch(url, { ...options, headers, credentials: "include" });
    if (!response.ok) {
      const errorData = await response.json().catch(() => ({ error: response.statusText }));
      throw new Error(errorData.error || `HTTP ${response.status}`);
    }
    return response.json();
  };

  const fetchData = async () => {
    try {
      setLoading(true);
      const [confirmationsData] = await Promise.all([
        authFetch("http://localhost:8080/admin/enrollment-periods/year-enrollment/my-confirmations"),
      ]);

      setConfirmations(confirmationsData);

      // If studentInfo is provided, use it to set student state for calculations
      if (studentInfo && studentInfo.currentYearOfStudy) {
        setStudent({ currentYearOfStudy: studentInfo.currentYearOfStudy, currentSemester: "Winter" });
      }

      // ensure selectedPeriod respects prop
      if (activePeriod) {
        setSelectedPeriod(activePeriod);
        setPeriods([activePeriod]);
      }
    } catch (err: any) {
      console.error("Failed to fetch data:", err);
      setErrorMessage(err.message || "Nepodarilo sa načítať dáta");
      setShowErrorModal(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    fetchData();
  }, []);

  const handleConfirmEnrollment = async () => {
    if (!selectedPeriod || !selectedPeriod.periodId) {
      setErrorMessage("Nebolo vybrané platné obdobie zápisu.");
      setShowErrorModal(true);
      return;
    }

    if (!selectedPeriod.isActive) {
      setErrorMessage("Toto obdobie zápisu nie je aktívne — nemôžete sa prihlásiť.");
      setShowErrorModal(true);
      return;
    }

    // Calculate target year and semester based on period or student info
    const currentYear = student?.currentYearOfStudy || selectedPeriod.yearOfStudy || 1;
    const currentSemester = student?.currentSemester || selectedPeriod.semester || "Winter";
    
    // If it's winter semester, next is summer same year, if summer then winter next year
    const targetYear = currentSemester === "Winter" ? currentYear : currentYear + 1;
    const targetSemester = currentSemester === "Winter" ? "Summer" : "Winter";

    setLoadingMessage("Potvrdzujem zápis na štúdium...");
    setShowLoadingModal(true);

    try {
      await authFetch("http://localhost:8080/admin/enrollment-periods/year-enrollment/confirm", {
        method: "POST",
        body: JSON.stringify({
          periodId: selectedPeriod.periodId,
          academicYear: selectedPeriod.academicYear,
          targetYearOfStudy: targetYear,
          targetSemester: targetSemester,
          notes: null,
        }),
      });

      await fetchData();
      setShowLoadingModal(false);
    } catch (err: any) {
      setShowLoadingModal(false);
      setErrorMessage(err.message || "Nepodarilo sa potvrdiť zápis");
      setShowErrorModal(true);
    }
  };

  const handleCancelEnrollment = async (enrollmentId: string) => {
    setLoadingMessage("Ruším potvrdenie zápisu...");
    setShowLoadingModal(true);

    try {
      await authFetch(`http://localhost:8080/admin/enrollment-periods/year-enrollment/cancel/${enrollmentId}`, {
        method: "DELETE",
      });

      await fetchData();
      setShowLoadingModal(false);
    } catch (err: any) {
      setShowLoadingModal(false);
      setErrorMessage(err.message || "Nepodarilo sa zrušiť potvrdenie");
      setShowErrorModal(true);
    }
  };

  const isAlreadyConfirmed = (period: EnrollmentPeriod) => {
    return confirmations.some(
      (c) =>
        c.academicYear === period.academicYear &&
        c.status === "confirmed"
    );
  };

  if (loading) {
    return (
      <section className={styles.card}>
        <h2>🎓 Zápis na štúdium</h2>
        <p>Načítavam...</p>
      </section>
    );
  }

  return (
    <section className={styles.card}>
      <h2>🎓 Zápis na štúdium</h2>

      {periods.length === 0 ? (
        <p className={styles.noData}>Momentálne nie je aktívne žiadne obdobie zápisu na štúdium.</p>
      ) : (
        <>
          {periods.length > 1 && (
            <div className={styles.periodSelector}>
              <label>
                Vyberte obdobie zápisu:
                <select
                  value={selectedPeriod?.periodId || ""}
                  onChange={(e) => {
                    const period = periods.find((p) => p.periodId === e.target.value);
                    setSelectedPeriod(period || null);
                  }}
                >
                  {periods.map((period) => (
                    <option key={period.periodId} value={period.periodId}>
                      {period.name}
                    </option>
                  ))}
                </select>
              </label>
            </div>
          )}

          {selectedPeriod && (
            <div className={styles.enrollmentInfo}>
              <p>
                <strong>Akademický rok:</strong> {selectedPeriod.academicYear}
              </p>
              <p>
                <strong>Semester:</strong> {selectedPeriod.semester === "Winter" ? "Zimný" : "Letný"}
              </p>
              <p>
                <strong>Obdobie zápisu:</strong>{" "}
                  {selectedPeriod?.startDate ? new Date(selectedPeriod.startDate).toLocaleDateString("sk-SK") : "-"} -{" "}
                  {selectedPeriod?.endDate ? new Date(selectedPeriod.endDate).toLocaleDateString("sk-SK") : "-"}
              </p>

              {isAlreadyConfirmed(selectedPeriod) ? (
                <button 
                  disabled 
                  style={{ 
                    padding: '12px 24px', 
                    fontSize: '16px', 
                    backgroundColor: '#28a745', 
                    color: 'white', 
                    border: 'none', 
                    borderRadius: '4px',
                    cursor: 'not-allowed',
                    marginTop: '15px'
                  }}
                >
                  ✅ Prihlásený
                </button>
              ) : (
                <button 
                  onClick={handleConfirmEnrollment}
                  disabled={!selectedPeriod?.isActive}
                  style={{ 
                    padding: '12px 24px', 
                    fontSize: '16px', 
                    backgroundColor: selectedPeriod?.isActive ? '#007bff' : '#9ca3af', 
                    color: 'white', 
                    border: 'none', 
                    borderRadius: '4px',
                    cursor: selectedPeriod?.isActive ? 'pointer' : 'not-allowed',
                    marginTop: '15px'
                  }}
                >
                  Prihlásiť sa
                </button>
              )}
            </div>
          )}
        </>
      )}

      {confirmations.length > 0 && (
        <div className={styles.confirmationsSection}>
          <h3>História potvrdení</h3>
          <table className={styles.studyTable}>
            <thead>
              <tr>
                <th>Akademický rok</th>
                <th>Cieľový ročník</th>
                <th>Semester</th>
                <th>Stav</th>
                <th>Potvrdené</th>
                <th>Akcia</th>
              </tr>
            </thead>
            <tbody>
              {confirmations.map((confirmation) => (
                <tr key={confirmation.enrollmentId}>
                  <td>{confirmation.academicYear}</td>
                  <td>{confirmation.targetYearOfStudy}. ročník</td>
                  <td>{confirmation.targetSemester === "Winter" ? "Zimný" : "Letný"}</td>
                  <td>
                    {confirmation.status === "confirmed" ? (
                      <span className={styles.confirmed}>✔️ Potvrdený</span>
                    ) : (
                      <span className={styles.pending}>⏳ {confirmation.status}</span>
                    )}
                  </td>
                  <td>{new Date(confirmation.confirmedAt).toLocaleDateString("sk-SK")}</td>
                  <td>
                    <button
                      className={styles.cancelButton}
                      onClick={() => handleCancelEnrollment(confirmation.enrollmentId)}
                    >
                      Zrušiť
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      <LoadingModal isOpen={showLoadingModal} message={loadingMessage} />
      <ErrorModal
        isOpen={showErrorModal}
        title="Chyba"
        message={errorMessage}
        type="error"
        onClose={() => setShowErrorModal(false)}
      />
    </section>
  );
};
