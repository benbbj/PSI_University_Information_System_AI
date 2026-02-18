import { useEffect, useState } from "react";
import styles from "./RegPageBody.module.css";
import LoadingModal from "./LoadingModal";
import ErrorModal from "./ErrorModal";


import type { EnrollmentPeriod, StudentInfo, ScheduleUnit } from "../types/enrollment";

// use ScheduleUnit from shared types

export const ScheduleTab = ({ activePeriod, studentInfo }: { activePeriod: EnrollmentPeriod | null; studentInfo: StudentInfo | null }) => {
  const [enrollmentPeriods, setEnrollmentPeriods] = useState<EnrollmentPeriod[]>(activePeriod ? [activePeriod] : []);
  const [selectedPeriod, setSelectedPeriod] = useState<EnrollmentPeriod | null>(activePeriod || null);
  const [scheduleUnits, setScheduleUnits] = useState<ScheduleUnit[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedUnitBySubject, setSelectedUnitBySubject] = useState<Record<string, string>>({});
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
      // Try to get detailed response text for debugging 403s
      let bodyText = '';
      try { bodyText = await response.text(); } catch (e) { bodyText = response.statusText; }
      console.error(`authFetch error: ${response.status} ${response.statusText} body:`, bodyText);
      // If JSON structure with { error: '...' } parse it
      try {
        const json = JSON.parse(bodyText || '{}');
        throw new Error(json && json.error ? json.error : `HTTP ${response.status}: ${response.statusText}`);
      } catch (e) {
        throw new Error(bodyText || `HTTP ${response.status}: ${response.statusText}`);
      }
    }
    return response.json();
  };

  // keep selectedPeriod in sync with prop
  useEffect(() => {
    const isValidId = (id: any) => typeof id === "string" && /^[0-9a-fA-F-]{36}$/.test(id);
    setEnrollmentPeriods(activePeriod && isValidId(activePeriod.periodId) ? [activePeriod] : []);
    setSelectedPeriod(activePeriod && isValidId(activePeriod.periodId) ? activePeriod : null);
    setLoading(false);
  }, [activePeriod]);

  // Fetch schedule units for selected period
  useEffect(() => {
    const isValidId = (id: any) => typeof id === "string" && /^[0-9a-fA-F-]{36}$/.test(id);
    if (!selectedPeriod || !isValidId(selectedPeriod.periodId)) return;

    // Only fetch units for a schedule period that is both inProgress and has been activated by admin (isActive)
    if (!selectedPeriod.isActive || !selectedPeriod.inProgress) {
      console.log("ScheduleTab: selected period is not active+inProgress — skipping fetch", selectedPeriod);
      setScheduleUnits([]);
      setLoading(false);
      return;
    }

    const fetchUnits = async () => {
      try {
        console.log("ScheduleTab: fetching units for selectedPeriod=", selectedPeriod);
        // Debug: ensure we have an authenticated user
        try {
          const token = localStorage.getItem('token');
          if (token) {
            const meRes = await fetch('http://localhost:8080/auth/me', { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' });
            const meBody = await meRes.text().catch(()=>'');
            try { console.log('ScheduleTab /auth/me', meRes.status, JSON.parse(meBody)); } catch { console.log('ScheduleTab /auth/me', meRes.status, meBody); }
          } else {
            console.log('ScheduleTab: no token present in localStorage');
          }
        } catch (e) {
          console.warn('ScheduleTab: /auth/me check failed', e);
        }
        setLoading(true);
        const qp = new URLSearchParams();
        if (studentInfo?.programId) qp.set("programId", studentInfo.programId);
        if (studentInfo?.currentYearOfStudy) qp.set("yearOfStudy", String(studentInfo.currentYearOfStudy));
        if (studentInfo?.facultyId) qp.set("facultyId", studentInfo.facultyId as string);

        const units = await authFetch(
          `http://localhost:8080/student/schedule-enrollment/period/${selectedPeriod.periodId}/units` + (qp.toString() ? `?${qp.toString()}` : "")
        );
        console.log("ScheduleTab: units=", units);
        setScheduleUnits(units);
        // initialize per-subject selection: prefer enrolled unit or first unit
        const bySubject: Record<string, string> = {};
        (units || []).forEach((u: any) => {
          const sid = u.subjectId;
          if (!bySubject[sid]) {
            if (u.isEnrolled) bySubject[sid] = u.scheduleUnitId;
            else bySubject[sid] = u.scheduleUnitId;
          } else {
            // if previously selected wasn't enrolled and new one is enrolled, prefer enrolled
            if (u.isEnrolled) bySubject[sid] = u.scheduleUnitId;
          }
        });
        console.log("ScheduleTab: selectedUnitBySubject init=", bySubject);
        setSelectedUnitBySubject(bySubject);
      } catch (err) {
        console.error("Failed to load schedule units:", err);
      } finally {
        setLoading(false);
      }
    };

    fetchUnits();
  }, [selectedPeriod]);

  const handleEnroll = async (scheduleUnitId: string) => {
    if (!selectedPeriod || !selectedPeriod.isActive) {
      setErrorModalData({ title: "Zápis nie je aktívny", message: "Tento zápis momentálne nie je aktívny — nemôžete zapisovať rozvrhové jednotky.", type: "warning" });
      setShowErrorModal(true);
      return;
    }
    try {
      setLoadingMessage("Zapisujem rozvrhovú jednotku...");
      setShowLoadingModal(true);
      // send enroll request and capture response (may be existing enrollment)
      const qp = new URLSearchParams();
      if (studentInfo?.programId) qp.set("programId", studentInfo.programId);
      if (studentInfo?.currentYearOfStudy) qp.set("yearOfStudy", String(studentInfo.currentYearOfStudy));
      if (studentInfo?.facultyId) qp.set("facultyId", studentInfo.facultyId as string);

      const enrollResp = await authFetch("http://localhost:8080/student/schedule-enrollment/enroll" + (qp.toString() ? `?${qp.toString()}` : ""), {
        method: "POST",
        body: JSON.stringify({
          scheduleUnitId,
          periodId: selectedPeriod?.periodId,
        }),
      });

      // Re-fetch units and my-enrollments, then merge state so UI reliably shows the lock
      const qp2 = new URLSearchParams();
      if (studentInfo?.programId) qp2.set("programId", studentInfo.programId);
      if (studentInfo?.currentYearOfStudy) qp2.set("yearOfStudy", String(studentInfo.currentYearOfStudy));
      if (studentInfo?.facultyId) qp2.set("facultyId", studentInfo.facultyId as string);

      const [units, myEnrollments] = await Promise.all([
        authFetch(`http://localhost:8080/student/schedule-enrollment/period/${selectedPeriod?.periodId}/units` + (qp2.toString() ? `?${qp2.toString()}` : "")),
        authFetch(`http://localhost:8080/student/schedule-enrollment/my-enrollments`),
      ]);

      // Build set of enrolled scheduleUnitIds from my-enrollments
      const enrolledSet = new Set<string>((myEnrollments || []).map((e: any) => e.scheduleUnitId));

      const mergedUnits = (units || []).map((u: any) => ({ ...u, isEnrolled: enrolledSet.has(u.scheduleUnitId) }));
      setScheduleUnits(mergedUnits);

      // Ensure per-subject selection prefers the enrolled unit
      const bySubject: Record<string, string> = {};
      (mergedUnits || []).forEach((u: any) => {
        const sid = u.subjectId;
        if (!bySubject[sid]) {
          if (u.isEnrolled) bySubject[sid] = u.scheduleUnitId;
          else bySubject[sid] = u.scheduleUnitId;
        } else {
          if (u.isEnrolled) bySubject[sid] = u.scheduleUnitId;
        }
      });
      setSelectedUnitBySubject((prev) => ({ ...prev, ...bySubject }));

      setShowLoadingModal(false);

      setErrorModalData({
        title: "Úspech",
        message: enrollResp && enrollResp.message ? enrollResp.message : "Rozvrhová jednotka bola úspešne zapísaná!",
        type: "success",
      });
      setShowErrorModal(true);
    } catch (err: any) {
      setShowLoadingModal(false);
      setErrorModalData({
        title: "Chyba",
        message: err.message || "Nepodarilo sa zapísať rozvrhovú jednotku.",
        type: "error",
      });
      setShowErrorModal(true);
    }
  };

  const handleUnenroll = async (scheduleUnitId: string) => {
    if (!selectedPeriod || !selectedPeriod.isActive) {
      setErrorModalData({ title: "Zápis nie je aktívny", message: "Tento zápis momentálne nie je aktívny — nemôžete odhlasovať rozvrhové jednotky.", type: "warning" });
      setShowErrorModal(true);
      return;
    }
    try {
      setLoadingMessage("Odhlasovanie z rozvrhovej jednotky...");
      setShowLoadingModal(true);

      await authFetch(`http://localhost:8080/student/schedule-enrollment/unenroll/${scheduleUnitId}`, {
        method: "DELETE",
      });

      // Re-fetch units and my-enrollments, then merge state
      const [units, myEnrollments] = await Promise.all([
        authFetch(`http://localhost:8080/student/schedule-enrollment/period/${selectedPeriod?.periodId}/units`),
        authFetch(`http://localhost:8080/student/schedule-enrollment/my-enrollments`),
      ]);

      const enrolledSet = new Set<string>((myEnrollments || []).map((e: any) => e.scheduleUnitId));
      const mergedUnits = (units || []).map((u: any) => ({ ...u, isEnrolled: enrolledSet.has(u.scheduleUnitId) }));
      setScheduleUnits(mergedUnits);

      // Update per-subject selection
      const bySubject: Record<string, string> = {};
      (mergedUnits || []).forEach((u: any) => {
        const sid = u.subjectId;
        if (!bySubject[sid]) {
          if (u.isEnrolled) bySubject[sid] = u.scheduleUnitId;
          else bySubject[sid] = u.scheduleUnitId;
        } else {
          if (u.isEnrolled) bySubject[sid] = u.scheduleUnitId;
        }
      });
      setSelectedUnitBySubject((prev) => ({ ...prev, ...bySubject }));

      setShowLoadingModal(false);
      setErrorModalData({
        title: "Úspech",
        message: "Rozvrhová jednotka bola úspešne odhlásená!",
        type: "success",
      });
      setShowErrorModal(true);
    } catch (err: any) {
      setShowLoadingModal(false);
      setErrorModalData({
        title: "Chyba",
        message: err.message || "Nepodarilo sa odhlásiť rozvrhovú jednotku.",
        type: "error",
      });
      setShowErrorModal(true);
    }
  };

  const formatTime = (timeString: string) => {
    if (!timeString) return "";
    // Extract time from timestamp "2025-11-10 10:00:00.0"
    const match = timeString.match(/(\d{2}):(\d{2})/);
    return match ? `${match[1]}:${match[2]}` : timeString;
  };

  const dayTranslation: Record<string, string> = {
    "Monday": "Pondelok",
    "Tuesday": "Utorok",
    "Wednesday": "Streda",
    "Thursday": "Štvrtok",
    "Friday": "Piatok",
    "Saturday": "Sobota",
    "Sunday": "Nedeľa",
  };

  if (loading && enrollmentPeriods.length === 0) {
    return <div className={styles.card}><p>Načítavam...</p></div>;
  }

  if (enrollmentPeriods.length === 0) {
    return (
      <section className={styles.card}>
        <h2>📅 Zápis do rozvrhu</h2>
        <p style={{color: "#000", textAlign: "center", padding: "2rem"}}>
          ❌ Momentálne nie je otvorený žiadny zápis do rozvrhu.
        </p>
      </section>
    );
  }

  return (
    <section className={styles.card}>
      <h2>📅 Zápis do rozvrhu</h2>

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
        <p>Načítavam rozvrhové jednotky...</p>
      ) : scheduleUnits.length > 0 ? (
        <div>
          {/* Group units by subject to present a per-subject dropdown and avoid multiple enrollments per subject */}
          {Object.values(
            scheduleUnits.reduce((acc: Record<string, ScheduleUnit[]>, u) => {
              acc[u.subjectId] = acc[u.subjectId] || [];
              acc[u.subjectId].push(u);
              return acc;
            }, {})
          ).map((group) => {
            const subjectId = group[0].subjectId;
            const subjectName = group[0].subjectName;
            const subjectCode = group[0].subjectCode;
            const enrolled = group.find((u) => u.isEnrolled);
            const selected = selectedUnitBySubject[subjectId] || group[0].scheduleUnitId;

            return (
              <div key={subjectId} style={{border: "1px solid #eee", borderRadius: 8, padding: 12, marginBottom: 10, display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 12}}>
                <div style={{flex: 1}}>
                  <div style={{fontWeight: 700}}>{subjectCode} — {subjectName}</div>
                  <div style={{fontSize: 13, color: '#666'}}>
                    {enrolled ? `Zapísaný: ${dayTranslation[enrolled.dayOfWeek] || enrolled.dayOfWeek} ${formatTime(enrolled.startTime)}` : 'Nie ste zapísaný na žiadnu rozvrhovú jednotku tohto predmetu.'}
                  </div>
                </div>

                <div style={{display: 'flex', alignItems: 'center', gap: 8}}>
                  <select
                    value={selected}
                    onChange={(e) => setSelectedUnitBySubject((prev) => ({...prev, [subjectId]: e.target.value}))}
                    style={{padding: '6px 10px', borderRadius: 6, border: '1px solid #ccc', minWidth: 320}}
                    disabled={!!enrolled || !selectedPeriod?.isActive} /* disable selection if already enrolled or enrollment not active */
                  >
                    {group.map((u) => (
                      <option key={u.scheduleUnitId} value={u.scheduleUnitId}>
                        {`${dayTranslation[u.dayOfWeek] || u.dayOfWeek} ${formatTime(u.startTime)} - ${formatTime(u.endTime)} | ${u.teacherName} | ${u.roomName}`}
                      </option>
                    ))}
                  </select>

                  {enrolled ? (
                    <button className={`${styles.buttonSmall} ${styles.removeBtn} ${!selectedPeriod?.isActive ? styles.buttonDisabled : ''}`} onClick={() => { if (selectedPeriod?.isActive) handleUnenroll(enrolled.scheduleUnitId); }} disabled={!selectedPeriod?.isActive}>
                      Odhlásiť sa
                    </button>
                  ) : (
                    <button className={`${styles.buttonSmall} ${styles.addBtn} ${!selectedPeriod?.isActive ? styles.buttonDisabled : ''}`} onClick={() => { if (selectedPeriod?.isActive) handleEnroll(selected); }} disabled={!selectedPeriod?.isActive}>
                      Zápisať sa
                    </button>
                  )}
                </div>
              </div>
            );
          })}
        </div>
      ) : (
        <p style={{color: "#000", textAlign: "center", padding: "1rem"}}>
          ❌ Žiadne rozvrhové jednotky. Najprv sa musíte zapísať do predmetov.
        </p>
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
