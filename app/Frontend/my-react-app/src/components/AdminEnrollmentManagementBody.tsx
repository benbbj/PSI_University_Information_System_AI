import React, { useEffect, useState } from "react";
import styles from "./AdminEnrollmentManagementBody.module.css";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";
import ErrorModal from "./ErrorModal";
import EnrollmentModal from "./EnrollmentModal";
import { useAuth } from "../AuthContextx";

type Semester = "Winter" | "Summer";

interface Period {
  periodId: string;
  name: string;
  academicYear: string;
  semester: Semester;
  yearOfStudy?: number | null;
  program?: { programId: string; name: string } | null;
  faculty?: { facultyId: string; name: string } | null;
  createdAt?: string | null;
  updatedAt?: string | null;
  isActive: boolean;
  enrollmentType?: "year" | "subject" | "schedule_unit";
}

const AdminEnrollmentManagementBody: React.FC = () => {
  const [periods, setPeriods] = useState<Period[]>([]);
  const [loading, setLoading] = useState<boolean>(true);
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Načítavam...");

  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorModalData, setErrorModalData] = useState({ title: "", message: "", type: "error" as "error" | "warning" | "success" });

  const [showCreateModal, setShowCreateModal] = useState(false);
  const [editingPeriod, setEditingPeriod] = useState<Period | null>(null);
  const [formData, setFormData] = useState({ name: "", academicYear: "", semester: "Winter" as Semester, isActive: false });

  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmModalData, setConfirmModalData] = useState<{ title: string; message: string; onConfirm: () => void } | null>(null);
  const [showEnrollmentsModal, setShowEnrollmentsModal] = useState(false);
  const [enrollmentsModalPeriodId, setEnrollmentsModalPeriodId] = useState<string | null>(null);

  const authFetch = async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem("token");
    const headers: any = { "Content-Type": "application/json", ...(options.headers || {}) };
    if (!token && !isLoggedIn) {
      // help developer/user: throw clear error so UI shows meaningful message
      throw new Error("No auth token found and user not logged in. Please login.");
    }
    headers.Authorization = `Bearer ${token}`;

    // pass through credentials if caller set it
    const fetchOpts: any = { ...options, headers };
    if ((options as any).credentials) fetchOpts.credentials = (options as any).credentials;

    console.debug(`[authFetch] ${fetchOpts.method || 'GET'} ${url} (token ${token ? 'present' : 'missing'})`);

    const res = await fetch(url, fetchOpts);
    if (!res.ok) {
      // try to extract server message
      let body = '';
      try { body = await res.text(); } catch (e) { /* ignore */ }
      if (res.status === 401 || res.status === 403) {
        // surface a friendlier message for auth errors
        const msg = body || `${res.status} ${res.statusText}`;
        throw new Error(`Auth error ${res.status}: ${msg}`);
      }
      throw new Error(body || `${res.status} ${res.statusText}`);
    }
    // try parse json, fallback to null
    try {
      return await res.json();
    } catch (e) {
      return null;
    }
  };

  const loadAll = async () => {
    setLoading(true);
    try {
      const data = await authFetch("http://localhost:8080/admin/periods");
      // backend stores active flag as `in_progress` in DB; map to isActive for UI
      const normalized = Array.isArray(data)
        ? data.map((p: any) => ({ ...p, isActive: p.isActive ?? p.in_progress ?? p.inProgress ?? false }))
        : [];
      setPeriods(normalized);
    } catch (err: any) {
      console.error(err);
      setErrorModalData({ title: "Chyba", message: err.message || "Nepodarilo sa načítať dáta.", type: "error" });
      setShowErrorModal(true);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => { loadAll(); }, []);

  const { isLoggedIn } = useAuth();

  const openCreateModal = () => {
    setEditingPeriod(null);
    setFormData({ name: "", academicYear: "", semester: "Winter", isActive: false });
    setShowCreateModal(true);
  };

  const openEditModal = (p: Period) => {
    setEditingPeriod(p);
    setFormData({ name: p.name || "", academicYear: p.academicYear || "", semester: p.semester || "Winter", isActive: !!p.isActive });
    setShowCreateModal(true);
  };

  const submitForm = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!formData.name || !formData.academicYear) {
      setErrorModalData({ title: "Chyba", message: "Vyplňte povinné polia.", type: "warning" });
      setShowErrorModal(true);
      return;
    }
    setShowCreateModal(false);
    setShowLoadingModal(true);
    setLoadingMessage(editingPeriod ? "Aktualizujem periodu..." : "Vytváram periodu...");
    try {
      // send `in_progress` to backend (DB column), UI uses `isActive`
      const payload: any = { name: formData.name, academicYear: formData.academicYear, semester: formData.semester, in_progress: formData.isActive };
      if (editingPeriod) {
        await authFetch(`http://localhost:8080/admin/periods/${editingPeriod.periodId}`, { method: "PUT", body: JSON.stringify(payload) });
      } else {
        await authFetch(`http://localhost:8080/admin/periods`, { method: "POST", body: JSON.stringify(payload) });
      }
      await loadAll();
      setErrorModalData({ title: 'Hotovo', message: editingPeriod ? 'Perióda upravená.' : 'Perióda vytvorená.', type: 'success' });
      setShowErrorModal(true);
    } catch (err: any) {
      console.error(err);
      setErrorModalData({ title: "Chyba", message: err.message || "Nepodarilo sa uložiť periodu.", type: "error" });
      setShowErrorModal(true);
    } finally {
      setShowLoadingModal(false);
    }
  };

  const confirmDelete = (p: Period) => {
    setConfirmModalData({ title: "Odstrániť periodu", message: `Naozaj odstrániť periodu ${p.name}?`, onConfirm: () => performDelete(p.periodId) });
    setShowConfirmModal(true);
  };

  const performDelete = async (id: string) => {
    setShowConfirmModal(false);
    setShowLoadingModal(true);
    setLoadingMessage("Odstraňujem periodu...");
    try {
      await authFetch(`http://localhost:8080/admin/periods/${id}`, { method: "DELETE" });
      setPeriods((prev) => prev.filter((x) => x.periodId !== id));
      setErrorModalData({ title: 'Hotovo', message: 'Perióda odstránená.', type: 'success' });
      setShowErrorModal(true);
    } catch (err: any) {
      setErrorModalData({ title: "Chyba", message: err.message || "Nepodarilo sa odstrániť periodu.", type: "error" });
      setShowErrorModal(true);
    } finally {
      setShowLoadingModal(false);
    }
  };

  const toggleActive = async (p: Period) => {
    setShowLoadingModal(true);
    setLoadingMessage("Aktualizujem stav...");
    try {
      await authFetch(`http://localhost:8080/admin/periods/${p.periodId}/toggle-active`, { method: "PATCH" });
      // reload full list so deactivations on server are reflected in UI
      await loadAll();
      setErrorModalData({ title: 'Hotovo', message: `Stav periódy aktualizovaný.`, type: 'success' });
      setShowErrorModal(true);
    } catch (err: any) {
      setErrorModalData({ title: "Chyba", message: err.message || "Nepodarilo sa zmeniť stav.", type: "error" });
      setShowErrorModal(true);
    } finally {
      setShowLoadingModal(false);
    }
  };

  if (loading) return <p className={styles.loading}>Načítavam...</p>;

  return (
    <div className={styles.container}>
      <div className={styles.contentWrapper}>
        <h1 className={styles.heading}>Správa periód</h1>

        {/* auth debug removed */}

        <div className={styles.controls} style={{ marginBottom: 12 }}>
          <button className={styles.addButton} onClick={openCreateModal}>+ Vytvoriť periodu</button>
        </div>

        <table className={styles.table}>
          <thead>
            <tr>
              <th>Názov</th>
              <th>Ak. rok</th>
              <th>Semester</th>
              <th>Vytvorené</th>
              <th>Aktualizované</th>
              <th>Stav</th>
              <th>Akcie</th>
            </tr>
          </thead>
          <tbody>
            {periods.length === 0 ? (
              <tr><td colSpan={7} style={{ textAlign: 'center', padding: '1rem' }}>Žiadne obdobia zápisu</td></tr>
            ) : (
              periods.map((p) => (
                <tr key={p.periodId}>
                  <td>{p.name}</td>
                  <td>{p.academicYear}</td>
                  <td>{p.semester === 'Winter' ? 'Zimný' : 'Letný'}</td>
                  <td>{p.createdAt ? new Date(p.createdAt).toLocaleString('sk-SK') : ''}</td>
                  <td>{p.updatedAt ? new Date(p.updatedAt).toLocaleString('sk-SK') : ''}</td>
                  <td><span className={p.isActive ? styles.statusActive : styles.statusInactive}>{p.isActive ? 'Aktívna' : 'Neaktívna'}</span></td>
                  <td onClick={(e) => e.stopPropagation()}>
                    <button className={styles.editButton} onClick={() => openEditModal(p)}>Upraviť</button>
                      <button className={styles.infoButton} onClick={() => { setEnrollmentsModalPeriodId(p.periodId); setShowEnrollmentsModal(true); }}>Zápisy</button>
                    <button className={styles.toggleButton} onClick={() => toggleActive(p)}>{p.isActive ? 'Deaktivovať' : 'Aktivovať'}</button>
                    <button className={styles.deleteButton} onClick={() => confirmDelete(p)}>Odstrániť</button>
                  </td>
                </tr>
              ))
            )}
          </tbody>
        </table>

        {showCreateModal && (
          <div className={styles.modal} onClick={() => setShowCreateModal(false)}>
            <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
              <h2>{editingPeriod ? 'Upraviť periodu' : 'Vytvoriť periodu'}</h2>
              <form onSubmit={(e) => { e.preventDefault(); submitForm(); }}>
                <label>Názov *<input value={formData.name} onChange={(e) => setFormData({ ...formData, name: e.target.value })} required /></label>
                <label>Akademický rok *<input value={formData.academicYear} onChange={(e) => setFormData({ ...formData, academicYear: e.target.value })} required /></label>
                <label>Semester<select value={formData.semester} onChange={(e) => setFormData({ ...formData, semester: e.target.value as Semester })}><option value="Winter">Zimný</option><option value="Summer">Letný</option></select></label>
                {/* start/end dates removed — DB does not store these */}
                <label style={{ display: 'block', marginTop: 8 }}><input type="checkbox" checked={formData.isActive} onChange={(e) => setFormData({ ...formData, isActive: e.target.checked })} /> Aktívne</label>
                <div style={{ marginTop: 12 }}>
                  <button type="submit" className={styles.submitButton}>{editingPeriod ? 'Uložiť' : 'Vytvoriť'}</button>
                  <button type="button" className={styles.cancelButton} onClick={() => setShowCreateModal(false)}>Zrušiť</button>
                </div>
              </form>
            </div>
          </div>
        )}

        {showLoadingModal && <LoadingModal isOpen={showLoadingModal} message={loadingMessage} />}
        {showEnrollmentsModal && (
          <EnrollmentModal isOpen={showEnrollmentsModal} periodId={enrollmentsModalPeriodId ?? undefined} onClose={() => { setShowEnrollmentsModal(false); setEnrollmentsModalPeriodId(null); }} />
        )}
        {showConfirmModal && confirmModalData && (
          <ConfirmModal isOpen={showConfirmModal} title={confirmModalData.title} message={confirmModalData.message} onConfirm={confirmModalData.onConfirm} onCancel={() => setShowConfirmModal(false)} type="danger" />
        )}
        {showErrorModal && <ErrorModal isOpen={showErrorModal} title={errorModalData.title} message={errorModalData.message} type={errorModalData.type} onClose={() => setShowErrorModal(false)} />}

      </div>
    </div>
  );
};

export default AdminEnrollmentManagementBody;
 
