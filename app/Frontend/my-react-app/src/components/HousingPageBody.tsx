import { useEffect, useState } from "react";
import { useAuth } from "../AuthContextx";
import styles from "./HousingPageBody.module.css";
import ConfirmModal from "./ConfirmModal";
import ErrorModal from "./ErrorModal";

interface AccommodationHistory {
  year: string;
  studyYear: number;
  building: string;
  status: "Prebieha" | "Ukončené";
  startDate: string;
  endDate?: string;
}

interface Application {
  academicYear: string;
  status: "Akceptovaná" | "Čaká na spracovanie" | "Zamietnutá";
  faculty: string;
  program: string;
  dormitory: string;
  note?: string;
}

export const HousingPageBody = () => {
  const [activeTab, setActiveTab] = useState<number>(0); // 0: Info, 1: Apply, 2: Applications
  const [history, setHistory] = useState<AccommodationHistory[]>([]);
  const [application, setApplication] = useState<Application | null>(null);
  const [isProcessOpen, setIsProcessOpen] = useState<boolean>(true);
  const auth = useAuth();
  const [periods, setPeriods] = useState<Array<any>>([]);
  const [requests, setRequests] = useState<any[]>([]);
  const [assignments, setAssignments] = useState<any[]>([]);
  const [faculties, setFaculties] = useState<any[]>([]);
  const [programs, setPrograms] = useState<any[]>([]);
  const [accommodations, setAccommodations] = useState<any[]>([]);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorModalMessage, setErrorModalMessage] = useState<string | null>(null);
  const [showConfirmModal, setShowConfirmModal] = useState(false);

  useEffect(() => {
    // load history & current application placeholders first
    setHistory([
      {
        year: "2024/2025",
        studyYear: 3,
        building: "SDJ9, Blok A, izba č. 612, 6p.",
        status: "Ukončené",
        startDate: "12.09.2024",
        endDate: "30.06.2025",
      },
    ]);

    // Fetch active enrollment periods (use public API path)
    const token = localStorage.getItem("token");
    fetch("http://localhost:8080/api/enrollment-periods/active", {
      headers: token ? { Authorization: `Bearer ${token}` } : {},
    })
      .then((r) => {
        if (!r.ok) {
          const msg = `Nepodarilo sa načítať obdobia (status ${r.status})`;
          console.error(msg, r.statusText);
          r.text().then((t) => console.error("Enrollment periods body:", t));
          setErrorModalMessage(msg);
          setShowErrorModal(true);
          setPeriods([]);
          return null;
        }
        return r.json();
      })
      .then((data) => {
        if (!data) return;
        setPeriods(Array.isArray(data) ? data : []);
      })
      .catch((e) => {
        const msg = `Chyba pri načítaní období: ${e}`;
        console.error(msg);
        setErrorModalMessage(msg);
        setShowErrorModal(true);
        setPeriods([]);
      });

    // Fetch student-specific requests & assignments when student is known
    const studentId = auth.user?.studentId;
    const token2 = localStorage.getItem("token");
    if (studentId) {
      fetch(`http://localhost:8080/api/accommodation/requests/student/${studentId}`, {
        headers: token2 ? { Authorization: `Bearer ${token2}` } : {},
      })
        .then((r) => {
          if (!r.ok) {
            const msg = `Nepodarilo sa načítať Vaše žiadosti (status ${r.status})`;
            console.error(msg, r.statusText);
            r.text().then((t) => console.error("Accommodation requests body:", t));
            setErrorModalMessage(msg);
            setShowErrorModal(true);
            setRequests([]);
            return null;
          }
          return r.json();
        })
        .then((data) => {
          if (!data) return;
          setRequests(Array.isArray(data) ? data : []);
        })
        .catch((e) => {
          const msg = `Chyba pri načítaní žiadostí: ${e}`;
          console.error(msg);
          setErrorModalMessage(msg);
          setShowErrorModal(true);
          setRequests([]);
        });

      fetch(`http://localhost:8080/api/accommodation/requests/student/${studentId}/assignments`, {
        headers: token2 ? { Authorization: `Bearer ${token2}` } : {},
      })
        .then((r) => {
          if (!r.ok) {
            const msg = `Nepodarilo sa načítať priradenia (status ${r.status})`;
            console.error(msg, r.statusText);
            r.text().then((t) => console.error("Accommodation assignments body:", t));
            setErrorModalMessage(msg);
            setShowErrorModal(true);
            setAssignments([]);
            return null;
          }
          return r.json();
        })
        .then((data) => {
          if (!data) return;
          setAssignments(Array.isArray(data) ? data : []);
        })
        .catch((e) => {
          const msg = `Chyba pri načítaní priradení: ${e}`;
          console.error(msg);
          setErrorModalMessage(msg);
          setShowErrorModal(true);
          setAssignments([]);
        });
    }

    // Fetch faculties, programs and accommodations for dropdowns
    const token3 = localStorage.getItem("token");
    // Faculties (backend mapping: /api/faculty)
    fetch("http://localhost:8080/api/faculty", { headers: token3 ? { Authorization: `Bearer ${token3}` } : {} })
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((data) => setFaculties(Array.isArray(data) ? data : []))
      .catch((err) => {
        const msg = `Nepodarilo sa načítať fakulty: ${err}`;
        console.warn(msg);
        setErrorModalMessage(msg);
        setShowErrorModal(true);
        setFaculties([]);
      });

    // Accommodations list (backend mapping: /api/accommodation/list)
    fetch("http://localhost:8080/api/accommodation/list", { headers: token3 ? { Authorization: `Bearer ${token3}` } : {} })
      .then((r) => (r.ok ? r.json() : Promise.reject(r)))
      .then((data) => setAccommodations(Array.isArray(data) ? data : []))
      .catch((err) => {
        const msg = `Nepodarilo sa načítať ubytovania: ${err}`;
        console.warn(msg);
        setErrorModalMessage(msg);
        setShowErrorModal(true);
        setAccommodations([]);
      });

    // Programs: fetch all programs (public endpoint)
    fetch("http://localhost:8080/api/programs", { headers: token3 ? { Authorization: `Bearer ${token3}` } : {} })
      .then((r) => {
        if (!r.ok) {
          const msg = `Nepodarilo sa načítať programy (status ${r.status})`;
          console.warn(msg);
          setErrorModalMessage(msg);
          setShowErrorModal(true);
          return [];
        }
        return r.json();
      })
      .then((data) => setPrograms(Array.isArray(data) ? data : []))
      .catch((e) => {
        const msg = `Chyba pri načítaní programov: ${e}`;
        console.warn(msg);
        setErrorModalMessage(msg);
        setShowErrorModal(true);
        setPrograms([]);
      });
  }, [auth.user?.studentId]);

  const renderTabs = () => (
    <div style={{ display: 'flex', gap: 8, marginBottom: 16 }}>
      <button className={styles.tabButton} onClick={() => setActiveTab(0)} aria-pressed={activeTab === 0}>Info a platby</button>
      <button className={styles.tabButton} onClick={() => setActiveTab(1)} aria-pressed={activeTab === 1}>Požiadať o ubytovanie</button>
      <button className={styles.tabButton} onClick={() => setActiveTab(2)} aria-pressed={activeTab === 2}>Vaše žiadosti</button>
    </div>
  );

  const [formData, setFormData] = useState({
    accommodationId: '',
    preferredRoomType: '',
    programId: '',
    facultyId: ''
  });

  useEffect(() =>{
    // set sensible defaults when options arrive
    if (!formData.facultyId && faculties.length > 0) setFormData(f => ({ ...f, facultyId: faculties[0].faculty_id || faculties[0].facultyId || '' }));
    if (!formData.programId && programs.length > 0) setFormData(f => ({ ...f, programId: programs[0].program_id || programs[0].programId || '' }));
    if (!formData.accommodationId && accommodations.length > 0) setFormData(f => ({ ...f, accommodationId: accommodations[0].accommodation_id || accommodations[0].accommodationId || '' }));
    if (!formData.preferredRoomType && accommodations.length > 0) setFormData(f => ({ ...f, preferredRoomType: accommodations[0].name || '' }));
  }, [faculties, programs, accommodations]);

  // No remote fetch here — programs are fetched once above. We'll filter them client-side in the select.

  // sendRequest performs the POST to create the accommodation request
  const sendRequest = () => {
    const studentId = auth.user?.studentId;
    if (!studentId) {
      setErrorModalMessage("Nie ste prihlásený ako študent.");
      setShowErrorModal(true);
      return;
    }

    const periodId = periods.length > 0 ? periods[0].periodId : undefined;
    const token = localStorage.getItem("token");
    const body = {
      studentId,
      periodId,
      accommodationId: formData.accommodationId || undefined,
      preferredRoomType: formData.preferredRoomType || undefined,
      facultyId: formData.facultyId || undefined,
      programId: formData.programId || undefined,
      notes: '',
    };

    fetch("http://localhost:8080/api/accommodation/requests", {
      method: "POST",
      headers: { "Content-Type": "application/json", ...(token ? { Authorization: `Bearer ${token}` } : {}) },
      body: JSON.stringify(body),
    })
      .then((r) => {
        if (!r.ok) {
          // try to get response text for helpful message
          return r.text().then((t) => {
            const msg = t || `Server returned ${r.status}`;
            setErrorModalMessage(msg);
            setShowErrorModal(true);
            return null;
          });
        }
        return r.json();
      })
      .then((data) => {
        if (!data) return;
        const facultyName = faculties.find(f => (f.faculty_id || f.facultyId) === body.facultyId)?.name || '';
        const facultyAbbr = faculties.find(f => (f.faculty_id || f.facultyId) === body.facultyId)?.abbreviation || '';
        const programObj = programs.find(p => (p.program_id || p.programId) === body.programId) || {};
        const programName = programObj.name || '';
        const programCode = programObj.code || programObj.programCode || '';
        const accommodationObj = accommodations.find(a => (a.accommodation_id || a.accommodationId) === body.accommodationId) || {};
        const accommodationName = accommodationObj.name || body.preferredRoomType || '';

        setApplication({
          academicYear: periods.length > 0 ? periods[0].academicYear : "",
          status: "Čaká na spracovanie",
          faculty: (facultyName || body.facultyId) + (facultyAbbr ? ` (${facultyAbbr})` : ''),
          program: (programName || body.programId) + (programCode ? ` — ${programCode}` : ''),
          dormitory: accommodationName,
        });
        setIsProcessOpen(false);
        setRequests((prev) => [data, ...prev]);
      })
      .catch((e) => {
        console.error("Error sending accommodation request", e);
        setErrorModalMessage(String(e));
        setShowErrorModal(true);
      })
      .finally(() => {
        setShowConfirmModal(false);
      });
  };

  return (
    <div className={styles.pageContainer}>
      <section className={styles.cardSection}>
        <div className={styles.cardHeader}>
          <h1>Ubytovanie 🏡</h1>
          <div className={styles.tabRow}>{renderTabs()}</div>
        </div>

        <div className={styles.cardInner}>
          {activeTab === 0 && (
            <>
              <h2>💳 Variabilný symbol pre platby za ubytovanie</h2>
              <p className={styles.symbolValue}>2022000710</p>

              <h3 style={{ marginTop: 16 }}>📜 Prehľad ubytovania počas štúdia</h3>
              {history.length === 0 ? (
                <p>Načítavam údaje...</p>
              ) : (
                <table className={styles.table}>
                  <thead>
                    <tr>
                      <th>Akad. rok</th>
                      <th>Rok štúdia</th>
                      <th>Ubytovanie</th>
                      <th>Od</th>
                      <th>Do</th>
                      <th>Status</th>
                    </tr>
                  </thead>
                  <tbody>
                    {history.map((item, idx) => (
                      <tr key={idx}>
                        <td>{item.year}</td>
                        <td>{item.studyYear}</td>
                        <td>{item.building}</td>
                        <td>{item.startDate}</td>
                        <td>{item.endDate || '-'}</td>
                        <td>
                          <span className={item.status === 'Prebieha' ? styles.ongoing : styles.ended}>{item.status}</span>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              )}
            </>
          )}

          {activeTab === 1 && (
            <>
              <h2>📝 Požiadať o ubytovanie</h2>
              {application ? (
                <div className={styles.applicationBox}>
                  <p><strong>Akad. rok:</strong> {application.academicYear}</p>
                  <p>
                    <strong>Stav žiadosti:</strong>{' '}
                    <span className={application.status === 'Akceptovaná' ? styles.accepted : application.status === 'Čaká na spracovanie' ? styles.pending : styles.rejected}>{application.status}</span>
                  </p>
                  <p><strong>Fakulta:</strong> {application.faculty}</p>
                  <p><strong>Študijný program:</strong> {application.program}</p>
                  <p><strong>Ubytovacie zariadenie:</strong> {application.dormitory}</p>
                  {application.note && (<p><strong>Poznámka:</strong> {application.note}</p>)}
                </div>
              ) : isProcessOpen ? (
                <form className={styles.form} onSubmit={(e) => e.preventDefault()}>
                  <label>
                    Ubytovacie obdobie:
                    <select onChange={(e) => { /* optional period override */ }}>
                      {periods.length === 0 ? <option>Načítavam obdobia...</option> : periods.map((p:any) => (
                        <option key={p.periodId} value={p.periodId}>{p.academicYear} - {p.name}</option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Ubytovacie zariadenie:
                    <select value={formData.accommodationId} onChange={(e) => setFormData({ ...formData, accommodationId: e.target.value, preferredRoomType: accommodations.find(a=> (a.accommodation_id||a.accommodationId)===e.target.value)?.name || '' })}>
                      {accommodations.length === 0 ? <option value="">Načítavam ubytovania...</option> : accommodations.map((a:any) => (
                        <option key={a.accommodation_id || a.accommodationId} value={a.accommodation_id || a.accommodationId}>{a.name}</option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Fakulta:
                    <select value={formData.facultyId} onChange={(e) => setFormData({ ...formData, facultyId: e.target.value })}>
                      {faculties.length === 0 ? <option value="">Načítavam fakulty...</option> : faculties.map((f:any) => (
                        <option key={f.faculty_id || f.facultyId} value={f.faculty_id || f.facultyId}>{f.name} {f.abbreviation ? `(${f.abbreviation})` : ''}</option>
                      ))}
                    </select>
                  </label>

                  <label>
                    Študijný program:
                    <select value={formData.programId} onChange={(e) => setFormData({ ...formData, programId: e.target.value })}>
                      {programs.length === 0 ? <option value="">Načítavam programy...</option> : programs.map((p:any) => (
                        <option key={p.program_id || p.programId} value={p.program_id || p.programId}>{p.name}</option>
                      ))}
                    </select>
                  </label>

                  <button type="button" onClick={() => setShowConfirmModal(true)}>Odoslať žiadosť</button>
                </form>
              ) : (
                <p>Proces žiadostí o ubytovanie momentálne nie je otvorený.</p>
              )}
            </>
          )}

          {activeTab === 2 && (
            <>
              <h2>🧾 Vaše žiadosti a priradenia</h2>

              <div className={styles.subSection}>
                <h3 className={styles.subSectionHeader}>Žiadosti</h3>
                {requests.length === 0 ? (
                  <p>Nemáte žiadne žiadosti.</p>
                ) : (
                  <div className={styles.tableWrap}>
                    <table className={styles.applicationsTable}>
                      <thead>
                        <tr>
                          <th>Dátum žiadosti</th>
                          <th>Stav</th>
                          <th>Preferovaný typ izby</th>
                          <th>Poznámka</th>
                        </tr>
                      </thead>
                      <tbody>
                        {requests.map((r, i) => (
                          <tr key={i}>
                            <td>{r.requestedAt?.split?.('T')[0] || r.requested_at?.split?.('T')[0] || '-'}</td>
                            <td><span className={r.status === 'Akceptovaná' ? styles.accepted : r.status === 'Čaká na spracovanie' ? styles.pending : styles.rejected}>{r.status}</span></td>
                            <td>{r.preferredRoomType || '—'}</td>
                            <td>{r.notes || r.note || '—'}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>

              <div className={styles.subSection}>
                <h3 className={styles.subSectionHeader}>Priradenia</h3>
                {assignments.length === 0 ? (
                  <p>Zatiaľ žiadne priradenia.</p>
                ) : (
                  <div className={styles.tableWrap}>
                    <table className={styles.applicationsTable}>
                      <thead>
                        <tr>
                          <th>Dátum priradenia</th>
                          <th>Jednotka</th>
                          <th>Stav</th>
                        </tr>
                      </thead>
                      <tbody>
                        {assignments.map((a, i) => (
                          <tr key={i}>
                            <td>{a.assignedAt?.split?.('T')[0] || a.assigned_at?.split?.('T')[0] || '-'}</td>
                            <td>{a.unit?.unitIdentifier || a.unit?.unit_identifier || '—'}</td>
                            <td>{a.status}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                )}
              </div>
            </>
          )}
        </div>
      </section>

        <ConfirmModal
          isOpen={showConfirmModal}
          title="Potvrdiť odoslanie žiadosti"
          message={
            `Obdobie: ${periods.length > 0 ? `${periods[0].academicYear} — ${periods[0].name || ''}` : 'Nedefinované'}\n` +
            `Fakulta: ${faculties.find(f => (f.faculty_id||f.facultyId) === formData.facultyId)?.name || formData.facultyId || '—'}\n` +
            `Program: ${programs.find(p => (p.program_id||p.programId) === formData.programId)?.name || formData.programId || '—'}\n` +
            `Ubytovanie: ${accommodations.find(a => (a.accommodation_id||a.accommodationId) === formData.accommodationId)?.name || formData.preferredRoomType || '—'}`
          }
          onConfirm={() => sendRequest()}
          onCancel={() => setShowConfirmModal(false)}
          confirmText="Potvrdiť a odoslať"
          cancelText="Zrušiť"
          type="warning"
        />

        <ErrorModal
          isOpen={showErrorModal}
          title={undefined}
          message={errorModalMessage || 'Neznáma chyba'}
          onClose={() => { setShowErrorModal(false); setErrorModalMessage(null); }}
          type={"error"}
        />
    </div>
  );
};
