import React, { useEffect, useState } from 'react';
import { useAuth } from '../AuthContextx';
import styles from './EnrollmentModal.module.css';
import ConfirmModal from './ConfirmModal';
import LoadingModal from './LoadingModal';
import ErrorModal from './ErrorModal';

interface Props { isOpen: boolean; periodId?: string; onClose: () => void; }

type EnrollmentTypeKey = 'year' | 'subject' | 'schedule_unit';

interface EnrollmentItem {
  enrollmentId: string;
  name: string;
  enrollmentType: EnrollmentTypeKey;
  yearOfStudy?: number | null;
  program?: { programId: string; name: string } | null;
  faculty?: { facultyId: string; name: string } | null;
  isActive?: boolean;
  startDate?: string | null;
  endDate?: string | null;
  period?: { periodId: string; name?: string } | null;
}

const TABS: { key: EnrollmentTypeKey; title: string }[] = [
  { key: 'year', title: 'Študijný zápis' },
  { key: 'subject', title: 'Zápis predmetov' },
  { key: 'schedule_unit', title: 'Zápis rozvrhových jednotiek' },
];

const API_BASE = 'http://localhost:8080';

const EnrollmentModal: React.FC<Props> = ({ isOpen, periodId, onClose }) => {
  const [tab, setTab] = useState<EnrollmentTypeKey>('year');
  const [items, setItems] = useState<EnrollmentItem[]>([]);
  const [loading, setLoading] = useState(false);
  const [programs, setPrograms] = useState<Array<{ programId: string; name: string }>>([]);
  const [faculties, setFaculties] = useState<Array<{ facultyId: string; name: string }>>([]);

  const [showForm, setShowForm] = useState(false);
  const [editing, setEditing] = useState<EnrollmentItem | null>(null);
  const [form, setForm] = useState<any>({ name: '', enrollmentType: 'year', yearOfStudy: '', programId: '', facultyId: '', startDate: '', endDate: '', isActive: false });
  const [isAdminView, setIsAdminView] = useState<boolean>(true);
  const [showStudentsFor, setShowStudentsFor] = useState<EnrollmentItem | null>(null);
  const [enrolledStudents, setEnrolledStudents] = useState<Array<any>>([]);
  const [showSubjectsFor, setShowSubjectsFor] = useState<EnrollmentItem | null>(null);
  const [subjectsForEnrollment, setSubjectsForEnrollment] = useState<Array<any>>([]);
  const [subjectStudents, setSubjectStudents] = useState<Array<any>>([]);
  const [currentSubjectIdForStudents, setCurrentSubjectIdForStudents] = useState<string | null>(null);
  const [showScheduleFor, setShowScheduleFor] = useState<EnrollmentItem | null>(null);
  const [scheduleUnitsForEnrollment, setScheduleUnitsForEnrollment] = useState<Array<any>>([]);
  const [scheduleUnitStudents, setScheduleUnitStudents] = useState<Array<any>>([]);
  const [currentScheduleUnitIdForStudents, setCurrentScheduleUnitIdForStudents] = useState<string | null>(null);
  const [processing, setProcessing] = useState(false);
  const [processingMessage, setProcessingMessage] = useState<string | undefined>(undefined);
  const [confirmState, setConfirmState] = useState<any>({ isOpen: false });
  const [errorOpen, setErrorOpen] = useState(false);
  const [errorMessage, setErrorMessage] = useState('');

  const authHeaders = (method?: string) => {
    const token = localStorage.getItem('token');
    // Don't add Content-Type for GET/HEAD to avoid preflight
    const headers: any = {};
    if (method && method.toUpperCase() !== 'GET' && method.toUpperCase() !== 'HEAD') headers['Content-Type'] = 'application/json';
    if (token) headers.Authorization = `Bearer ${token}`;
    return headers;
  };

  const normalize = (raw: any): EnrollmentItem => ({
    enrollmentId: raw.enrollmentId || raw.enrollment_id,
    name: raw.name,
    enrollmentType: (raw.enrollmentType || raw.enrollment_type || raw.type || 'year').toString().toLowerCase(),
    yearOfStudy: raw.yearOfStudy ?? raw.year_of_study ?? null,
    program: raw.program ? { programId: raw.program.programId || raw.program.program_id, name: raw.program.name } : null,
    faculty: raw.faculty ? { facultyId: raw.faculty.facultyId || raw.faculty.faculty_id, name: raw.faculty.name } : null,
    isActive: raw.isActive ?? raw.is_active ?? raw.active ?? false,
    startDate: raw.startDate ?? raw.start_date ?? null,
    endDate: raw.endDate ?? raw.end_date ?? null,
    period: raw.period ? { periodId: raw.period.periodId || raw.period.period_id, name: raw.period.name } : null,
  });

  const { isLoggedIn, user } = useAuth();

  const loadData = async () => {
    setLoading(true);
    try {
      // avoid calling admin endpoints when not logged in as admin
      if (!isLoggedIn || !(user && (user.role === 'admin' || user.role === 'ADMIN' || user.role === 'ROLE_ADMIN'))) {
        console.warn('Not logged in as admin — skipping admin enrollment load');
        setItems([]);
        setLoading(false);
        return;
      }

      // DEBUG: log token and /auth/me for troubleshooting 403
      try {
        const token = localStorage.getItem('token');
        console.log('[EnrollmentModal] token present:', !!token);
        if (token) {
          const meRes = await fetch(`${API_BASE}/auth/me`, { headers: { Authorization: `Bearer ${token}` }, credentials: 'include' });
          const meText = await meRes.text().catch(() => '');
          try { console.log('[EnrollmentModal] /auth/me', meRes.status, JSON.parse(meText)); } catch { console.log('[EnrollmentModal] /auth/me', meRes.status, meText); }
        }
      } catch (e) {
        console.log('[EnrollmentModal] auth/me check failed', e);
      }
      const url = periodId ? `${API_BASE}/admin/enrollment-periods?periodId=${encodeURIComponent(periodId)}` : `${API_BASE}/admin/enrollment-periods`;
      const res = await fetch(url, { headers: authHeaders('GET'), credentials: 'include' });
      if (!res.ok) {
        const body = await res.text().catch(() => res.statusText);
        console.error('[EnrollmentModal] GET /admin/enrollment-periods failed', res.status, body);
        // If 403 (not admin), attempt to fetch active periods (read-only) as a fallback
        if (res.status === 403) {
          try {
            const r2 = await fetch(`${API_BASE}/admin/enrollment-periods/active`, { headers: authHeaders('GET'), credentials: 'include' });
            if (r2.ok) {
              const arr2 = await r2.json();
              setItems(Array.isArray(arr2) ? arr2.map(normalize) : []);
              setIsAdminView(false);
              setLoading(false);
              return;
            }
          } catch (e2) {
            console.error('[EnrollmentModal] fallback to /active failed', e2);
          }
        }
        throw new Error(body || `${res.status} ${res.statusText}`);
      }
      const arr = await res.json();
      console.log('Fetched enrollments:', arr);
      const norm = Array.isArray(arr) ? arr.map(normalize) : [];
      setItems(norm);
    } catch (e: any) {
      console.error('Failed to load enrollments', e.message || e);
      const msg = (e && (e.message || e)) || 'Neznáma chyba pri načítaní zápisov';
      setErrorMessage(String(msg));
      setErrorOpen(true);
      setItems([]);
    } finally { setLoading(false); }
  };

  const loadProgramsFaculties = async () => {
    try {
      const p = await fetch(`${API_BASE}/admin/programs`, { headers: authHeaders('GET'), credentials: 'include' });
      if (p.ok) { const data = await p.json(); setPrograms(Array.isArray(data) ? data.map((x:any)=>({ programId: x.programId||x.program_id, name: x.name })) : []); }
    } catch (e) { /* ignore */ }
    try {
      const f = await fetch(`${API_BASE}/api/faculty`, { headers: authHeaders('GET'), credentials: 'include' });
      if (f.ok) { const data = await f.json(); setFaculties(Array.isArray(data) ? data.map((x:any)=>({ facultyId: x.facultyId||x.faculty_id, name: x.name })) : []); }
    } catch (e) { /* ignore */ }
  };

  const loadYearConfirmations = async (periodIdParam?: string, targetYearParam?: number | null) => {
    if (!periodIdParam) {
      setErrorMessage('Perióda nie je dostupná pre tento zápis');
      setErrorOpen(true);
      return;
    }
    try {
      const res = await fetch(`${API_BASE}/admin/enrollment-periods/${encodeURIComponent(periodIdParam)}/year-confirmations`, { headers: authHeaders('GET'), credentials: 'include' });
      if (!res.ok) throw new Error(await res.text().catch(()=>res.statusText));
      const arr = await res.json();
      // If the enrollment we're inspecting has a specific yearOfStudy, filter by it
      const y = typeof targetYearParam !== 'undefined' ? targetYearParam : (showStudentsFor?.yearOfStudy ?? null);
      const filtered = Array.isArray(arr) ? arr.filter((it:any)=> {
        if (y == null) return true;
        return (it.targetYearOfStudy == null ? null : Number(it.targetYearOfStudy)) === Number(y);
      }) : [];
      setEnrolledStudents(filtered);
    } catch (e:any) {
      console.error('Failed to load year confirmations', e);
      setErrorMessage('Nepodarilo sa načítať zoznam zapísaných študentov');
      setErrorOpen(true);
      setEnrolledStudents([]);
    }
  };

  const loadSubjectsForEnrollment = async (enrollment?: EnrollmentItem | null) => {
    if (!enrollment || !enrollment.period?.periodId) {
      setErrorMessage('Perióda nie je dostupná pre tento zápis predmetov');
      setErrorOpen(true);
      return;
    }
    try {
      setLoading(true);
      const res = await fetch(`${API_BASE}/api/subject-enrollment-request/period/${encodeURIComponent(enrollment.period.periodId)}/subjects`, { headers: authHeaders('GET'), credentials: 'include' });
      if (!res.ok) throw new Error(await res.text().catch(()=>res.statusText));
      const arr = await res.json();
      // filter subjects by enrollment criteria (year/program) when provided
      const filtered = Array.isArray(arr) ? arr.filter((s:any)=> {
        if (enrollment.yearOfStudy != null && s.year != null && Number(s.year) !== Number(enrollment.yearOfStudy)) return false;
        if (enrollment.program && enrollment.program.programId && s.program && (s.program.programId || s.program) ) {
          const subjProg = s.program.programId || s.program;
          if (subjProg && subjProg.toString() !== enrollment.program.programId) return false;
        }
        // faculty filtering omitted if backend doesn't provide faculty on subject
        return true;
      }) : [];
      setSubjectsForEnrollment(filtered);
      setShowSubjectsFor(enrollment);
    } catch (e:any) {
      console.error('Failed to load subjects for enrollment', e);
      setErrorMessage('Nepodarilo sa načítať predmety pre tento zápis');
      setErrorOpen(true);
      setSubjectsForEnrollment([]);
    } finally { setLoading(false); }
  };

  const loadStudentsForSubject = async (subjectId: string, periodId?: string) => {
    if (!subjectId) return;
    try {
      setLoading(true);
      const url = `${API_BASE}/api/subject-enrollment-request/admin/subject/${encodeURIComponent(subjectId)}/students${periodId?`?periodId=${encodeURIComponent(periodId)}`:''}`;
      const token = localStorage.getItem('token');
      console.log('[EnrollmentModal] loadStudentsForSubject token present:', !!token, 'url:', url);
      const res = await fetch(url, { headers: authHeaders('GET'), credentials: 'include' });
      if (!res.ok) {
        const body = await res.text().catch(()=>res.statusText);
        console.error('[EnrollmentModal] loadStudentsForSubject failed', res.status, body);
        if (res.status === 403) {
          setErrorMessage('Prístup odmietnutý: nemáte administrátorské práva pre tento zdroj (403)');
          setErrorOpen(true);
          setSubjectStudents([]);
          return;
        }
        throw new Error(body || `${res.status} ${res.statusText}`);
      }
      const arr = await res.json();
      setSubjectStudents(Array.isArray(arr) ? arr : []);
      setCurrentSubjectIdForStudents(subjectId);
    } catch (e:any) {
      console.error('Failed to load students for subject', e);
      setErrorMessage('Nepodarilo sa načítať študentov pre predmet: ' + (e?.message || e));
      setErrorOpen(true);
      setSubjectStudents([]);
    } finally { setLoading(false); }
  };

  const loadScheduleUnitsForEnrollment = async (enrollment?: EnrollmentItem | null) => {
    if (!enrollment) return;
    if (!enrollment.yearOfStudy || !enrollment.program?.programId || !enrollment.faculty?.facultyId) {
      setErrorMessage('Pre zobrazenie rozvrhových jednotiek potrebujete mať vyplnený ročník, program a fakultu');
      setErrorOpen(true);
      return;
    }
    try {
      setLoading(true);
      let q = `?yearOfStudy=${encodeURIComponent(String(enrollment.yearOfStudy))}&programId=${encodeURIComponent(enrollment.program.programId)}&facultyId=${encodeURIComponent(enrollment.faculty.facultyId)}`;
      if (enrollment.period?.periodId) q += `&periodId=${encodeURIComponent(enrollment.period.periodId)}`;
      const url = `${API_BASE}/admin/schedule-enrollment/units${q}`;
      const res = await fetch(url, { headers: authHeaders('GET'), credentials: 'include' });
      if (!res.ok) { const body = await res.text().catch(()=>res.statusText); throw new Error(body || `${res.status}`); }
      const arr = await res.json();
      setScheduleUnitsForEnrollment(Array.isArray(arr)?arr:[]);
      setShowScheduleFor(enrollment);
    } catch (e:any) {
      console.error('Failed to load schedule units', e);
      setErrorMessage('Nepodarilo sa načítať rozvrhové jednotky: ' + (e?.message||e)); setErrorOpen(true);
      setScheduleUnitsForEnrollment([]);
    } finally { setLoading(false); }
  };

  const loadStudentsForScheduleUnit = async (scheduleUnitId: string) => {
    if (!scheduleUnitId) return;
    try {
      setLoading(true);
      const url = `${API_BASE}/admin/schedule-enrollment/unit/${encodeURIComponent(scheduleUnitId)}/students`;
      const res = await fetch(url, { headers: authHeaders('GET'), credentials: 'include' });
      if (!res.ok) { const body = await res.text().catch(()=>res.statusText); throw new Error(body || `${res.status}`); }
      const arr = await res.json();
      setScheduleUnitStudents(Array.isArray(arr)?arr:[]);
      setCurrentScheduleUnitIdForStudents(scheduleUnitId);
    } catch (e:any) {
      console.error('Failed to load students for schedule unit', e);
      setErrorMessage('Nepodarilo sa načítať študentov pre rozvrhovú jednotku: ' + (e?.message||e)); setErrorOpen(true);
      setScheduleUnitStudents([]);
    } finally { setLoading(false); }
  };

  const approveScheduleEnrollment = async (enrollmentId: string) => {
    if (!enrollmentId) return;
    setConfirmState({ isOpen: true, title: 'Schváliť rozvrhovú jednotku', message: 'Skutočne chcete schváliť tohto študenta?', confirmText: 'Schváliť', type: 'warning', onConfirm: async () => {
      setConfirmState({ isOpen: false }); setProcessing(true); setProcessingMessage('Schvaľujem...');
      try {
        const res = await fetch(`${API_BASE}/admin/schedule-enrollment/admin/approve/${encodeURIComponent(enrollmentId)}`, { method: 'PATCH', headers: authHeaders('PATCH'), credentials: 'include' });
        if (!res.ok) throw new Error(await res.text().catch(()=>res.statusText));
        await loadStudentsForScheduleUnit(currentScheduleUnitIdForStudents || '');
      } catch (e:any) { console.error('Approve schedule failed', e); setErrorMessage('Chyba pri schvaľovaní rozvrhovej jednotky'); setErrorOpen(true); }
      finally { setProcessing(false); setProcessingMessage(undefined); }
    }, onCancel: () => setConfirmState({ isOpen: false }) });
  };

  const unapproveScheduleEnrollment = async (enrollmentId: string) => {
    if (!enrollmentId) return;
    setConfirmState({ isOpen: true, title: 'Zrušiť schválenie', message: 'Naozaj chcete zrušiť schválenie?', confirmText: 'Zrušiť', type: 'danger', onConfirm: async () => {
      setConfirmState({ isOpen: false }); setProcessing(true); setProcessingMessage('Zrušujem...');
      try {
        const res = await fetch(`${API_BASE}/admin/schedule-enrollment/admin/unapprove/${encodeURIComponent(enrollmentId)}`, { method: 'PATCH', headers: authHeaders('PATCH'), credentials: 'include' });
        if (!res.ok) throw new Error(await res.text().catch(()=>res.statusText));
        await loadStudentsForScheduleUnit(currentScheduleUnitIdForStudents || '');
      } catch (e:any) { console.error('Unapprove schedule failed', e); setErrorMessage('Chyba pri zrušení schválenia rozvrhovej jednotky'); setErrorOpen(true); }
      finally { setProcessing(false); setProcessingMessage(undefined); }
    }, onCancel: () => setConfirmState({ isOpen: false }) });
  };

  const approveSubjectStudent = async (subjectId: string, studentId: string, periodId?: string) => {
    if (!subjectId || !studentId || !periodId) return;
    setConfirmState({ isOpen: true, title: 'Schváliť zápis', message: 'Skutočne chcete schváliť tohto študenta pre predmet?', confirmText: 'Schváliť', type: 'warning', onConfirm: async () => {
      setConfirmState({ isOpen: false });
      setProcessing(true); setProcessingMessage('Schvaľujem...');
      try {
        const res = await fetch(`${API_BASE}/api/subject-enrollment/admin/approve/${encodeURIComponent(subjectId)}/${encodeURIComponent(studentId)}/${encodeURIComponent(periodId)}`, { method: 'PATCH', headers: authHeaders('PATCH'), credentials: 'include' });
        if (!res.ok) throw new Error(await res.text().catch(()=>res.statusText));
        await loadStudentsForSubject(subjectId, periodId);
      } catch (e:any) {
        console.error('Approve subject student failed', e);
        setErrorMessage('Chyba pri schvaľovaní zápisu predmetu'); setErrorOpen(true);
      } finally { setProcessing(false); setProcessingMessage(undefined); }
    }, onCancel: () => setConfirmState({ isOpen: false }) });
  };

  const unapproveSubjectStudent = async (subjectId: string, studentId: string, periodId?: string) => {
    if (!subjectId || !studentId || !periodId) return;
    setConfirmState({ isOpen: true, title: 'Zrušiť schválenie', message: 'Naozaj chcete zrušiť schválenie tohto študenta pre predmet?', confirmText: 'Zrušiť', type: 'danger', onConfirm: async () => {
      setConfirmState({ isOpen: false });
      setProcessing(true); setProcessingMessage('Zrušujem schválenie...');
      try {
        const res = await fetch(`${API_BASE}/api/subject-enrollment/admin/unapprove/${encodeURIComponent(subjectId)}/${encodeURIComponent(studentId)}/${encodeURIComponent(periodId)}`, { method: 'PATCH', headers: authHeaders('PATCH'), credentials: 'include' });
        if (!res.ok) throw new Error(await res.text().catch(()=>res.statusText));
        await loadStudentsForSubject(subjectId, periodId);
      } catch (e:any) {
        console.error('Unapprove subject student failed', e);
        setErrorMessage('Chyba pri zrušení schválenia zápisu predmetu'); setErrorOpen(true);
      } finally { setProcessing(false); setProcessingMessage(undefined); }
    }, onCancel: () => setConfirmState({ isOpen: false }) });
  };

  const approveYearEnrollment = async (yearEnrollmentId: string) => {
    if (!yearEnrollmentId) return;
    setConfirmState({ isOpen: true, title: 'Schváliť študenta', message: 'Skutočne chcete schváliť tohto študenta?', confirmText: 'Schváliť', type: 'warning', onConfirm: async () => {
      setConfirmState({ isOpen: false });
      setProcessing(true); setProcessingMessage('Schvaľujem...');
      try {
        const res = await fetch(`${API_BASE}/admin/enrollment-periods/year-enrollment/admin-approve/${encodeURIComponent(yearEnrollmentId)}`, { method: 'PATCH', headers: authHeaders('PATCH'), credentials: 'include' });
        if (!res.ok) throw new Error(await res.text().catch(()=>res.statusText));
        await loadYearConfirmations(showStudentsFor?.period?.periodId, showStudentsFor?.yearOfStudy ?? null);
      } catch (e:any) {
        console.error('Failed to approve year enrollment', e);
        setErrorMessage('Chyba pri schvaľovaní potvrdzujúceho zápisu');
        setErrorOpen(true);
      } finally { setProcessing(false); setProcessingMessage(undefined); }
    }, onCancel: () => setConfirmState({ isOpen: false }) });
  };

  const unapproveYearEnrollment = async (yearEnrollmentId: string) => {
    if (!yearEnrollmentId) return;
    setConfirmState({ isOpen: true, title: 'Zrušiť schválenie', message: 'Naozaj chcete zrušiť schválenie tohto študenta?', confirmText: 'Zrušiť', type: 'danger', onConfirm: async () => {
      setConfirmState({ isOpen: false });
      setProcessing(true); setProcessingMessage('Zrušujem schválenie...');
      try {
        const res = await fetch(`${API_BASE}/admin/enrollment-periods/year-enrollment/admin-unapprove/${encodeURIComponent(yearEnrollmentId)}`, { method: 'PATCH', headers: authHeaders('PATCH'), credentials: 'include' });
        if (!res.ok) throw new Error(await res.text().catch(()=>res.statusText));
        await loadYearConfirmations(showStudentsFor?.period?.periodId, showStudentsFor?.yearOfStudy ?? null);
      } catch (e:any) {
        console.error('Failed to unapprove year enrollment', e);
        setErrorMessage('Chyba pri zrušení schválenia potvrdzujúceho zápisu');
        setErrorOpen(true);
      } finally { setProcessing(false); setProcessingMessage(undefined); }
    }, onCancel: () => setConfirmState({ isOpen: false }) });
  };

  const fmt = (val?: string | null) => {
    if (!val) return '';
    try { const d = new Date(val); return d.toLocaleString('sk-SK'); } catch { return val; }
  };

  useEffect(() => {
    if (!isOpen) return;
    loadData();
    loadProgramsFaculties();
  }, [isOpen]);

  useEffect(() => { if (!isOpen) { setShowForm(false); setEditing(null); } }, [isOpen]);

  const openCreate = (type: EnrollmentTypeKey) => {
    setEditing(null);
    setForm({ name: '', enrollmentType: type, yearOfStudy: '', programId: '', facultyId: '', startDate: '', endDate: '', isActive: false });
    setShowForm(true);
  }

  const openEdit = (it: EnrollmentItem) => {
    setEditing(it);
    const sd = it.startDate ? (it.startDate.length>=16 ? it.startDate.slice(0,16) : it.startDate) : '';
    const ed = it.endDate ? (it.endDate.length>=16 ? it.endDate.slice(0,16) : it.endDate) : '';
    setForm({ name: it.name, enrollmentType: it.enrollmentType, yearOfStudy: it.yearOfStudy ?? '', programId: it.program?.programId ?? '', facultyId: it.faculty?.facultyId ?? '', startDate: sd, endDate: ed, isActive: !!it.isActive });
    setShowForm(true);
  };

  const makeIso = (val: string) => { if (!val) return null; return val.length===16? `${val}:00` : val; };

  const submitForm = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    const payload: any = { name: form.name, enrollmentType: form.enrollmentType, yearOfStudy: form.yearOfStudy ? parseInt(form.yearOfStudy) : null, programId: form.programId || undefined, facultyId: form.facultyId || undefined, startDate: makeIso(form.startDate), endDate: makeIso(form.endDate), isActive: !!form.isActive };
    if (periodId) payload.periodId = periodId;
    try {
      if (!isAdminView) throw new Error('Insufficient permissions');
      if (editing) {
        const res = await fetch(`${API_BASE}/admin/enrollment-periods/${editing.enrollmentId}`, { method: 'PUT', headers: authHeaders('PUT'), credentials: 'include', body: JSON.stringify(payload) });
        if (!res.ok) throw new Error(await res.text().catch(()=>res.statusText));
      } else {
        const res = await fetch(`${API_BASE}/admin/enrollment-periods`, { method: 'POST', headers: authHeaders('POST'), credentials: 'include', body: JSON.stringify(payload) });
        if (!res.ok) throw new Error(await res.text().catch(()=>res.statusText));
      }
      await loadData();
      setShowForm(false); setEditing(null);
    } catch (err:any) {
      console.error('Failed to submit form', err);
      setErrorMessage('Chyba: ' + (err.message || err));
      setErrorOpen(true);
    }
  };

  const remove = async (id: string) => {
    setConfirmState({ isOpen: true, title: 'Odstrániť zápis', message: 'Naozaj odstrániť?', confirmText: 'Odstrániť', type: 'danger', onConfirm: async () => {
      setConfirmState({ isOpen: false });
      try {
        if (!isAdminView) throw new Error('Insufficient permissions');
        setProcessing(true); setProcessingMessage('Odstraňujem...');
        const res = await fetch(`${API_BASE}/admin/enrollment-periods/${id}`, { method: 'DELETE', headers: authHeaders('DELETE'), credentials: 'include' });
        if (!res.ok) throw new Error(await res.text().catch(()=>res.statusText));
        await loadData();
      } catch (e:any) { setErrorMessage('Chyba: ' + (e.message||e)); setErrorOpen(true); }
      finally { setProcessing(false); setProcessingMessage(undefined); }
    }, onCancel: () => setConfirmState({ isOpen: false }) });
  };

  const toggle = (item: EnrollmentItem) => {
    if (!isAdminView) { setErrorMessage('Nemáte oprávnenie'); setErrorOpen(true); return; }
    const willActivate = !item.isActive;
    const title = willActivate ? 'Aktivovať zápis' : 'Deaktivovať zápis';
    const message = willActivate ? `Skutočne chcete aktivovať zápis "${item.name}"?` : `Skutočne chcete deaktivovať zápis "${item.name}"?`;
    setConfirmState({ isOpen: true, title, message, confirmText: willActivate ? 'Aktivovať' : 'Deaktivovať', type: 'warning', onConfirm: async () => {
      setConfirmState({ isOpen: false });
      setProcessing(true); setProcessingMessage(willActivate ? 'Aktivujem...' : 'Deaktivujem...');
      try {
        const res = await fetch(`${API_BASE}/admin/enrollment-periods/${encodeURIComponent(item.enrollmentId)}/toggle-active`, { method: 'PATCH', headers: authHeaders('PATCH'), credentials: 'include' });
        if (!res.ok) {
          const body = await res.text().catch(() => res.statusText);
          throw new Error(body || `${res.status} ${res.statusText}`);
        }
        await loadData();
      } catch (e:any) {
        console.error('Toggle active failed', e);
        setErrorMessage(String(e?.message || e) || 'Chyba pri zmene stavu');
        setErrorOpen(true);
      } finally { setProcessing(false); setProcessingMessage(undefined); }
    }, onCancel: () => setConfirmState({ isOpen: false }) });
  };

  const closeError = () => { setErrorOpen(false); setErrorMessage(''); };

  const visible = items.filter(i => i.enrollmentType === tab && (!periodId || (i.period && (i.period.periodId === periodId))));

  if (!isOpen) return null;

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.content} onClick={(e)=>e.stopPropagation()}>
        <div className={styles.header}>
          <h3 className={styles.title}>Zápisy pre periódu</h3>
          <button className={styles.close} onClick={onClose}>×</button>
        </div>
        <div className={styles.body}>
            {!isAdminView && (
              <div style={{ background: '#fff3cd', padding: 8, borderRadius: 4, marginBottom: 12, color: '#664d03' }}>
                Prístup iba na čítanie: váš účet nemá administrátorské práva pre správu zápisov.
              </div>
            )}
          <div style={{ display: 'flex', gap: 8, marginBottom: 12 }}>
            {TABS.map(t => (
              <button key={t.key} onClick={()=>setTab(t.key)} className={tab===t.key?styles.tabActive:styles.tab}>{t.title}</button>
            ))}
            <div style={{ marginLeft: 'auto' }}>
                {isAdminView ? <button className={styles.addButton} onClick={()=>openCreate(tab)}>+ Vytvoriť</button> : <button className={styles.addButton} disabled style={{ opacity: 0.5, cursor: 'not-allowed' }}>+ Vytvoriť</button>}
            </div>
          </div>

          {loading ? <p>Načítavam...</p> : (
            <table className={styles.table}>
              <thead>
                <tr>
                  <th>Názov</th>
                  <th>Typ</th>
                  <th>Rok</th>
                  <th>Program</th>
                  <th>Fakulta</th>
                  <th>Začiatok</th>
                  <th>Koniec</th>
                  <th>Aktívne</th>
                  <th>Akcie</th>
                </tr>
              </thead>
              <tbody>
                {visible.length===0 ? <tr><td colSpan={9} style={{ textAlign:'center', padding: '1rem' }}>Žiadne záznamy</td></tr> : visible.map(it=> (
                  <tr key={it.enrollmentId}>
                    <td>{it.name}</td>
                    <td>{it.enrollmentType === 'year' ? 'Študijný zápis' : it.enrollmentType === 'subject' ? 'Zápis predmetov' : 'Zápis rozvrhových jednotiek'}</td>
                    <td>{it.yearOfStudy != null ? it.yearOfStudy : 'Všetky'}</td>
                    <td>{it.program?.name ?? '-'}</td>
                    <td>{it.faculty?.name ?? '-'}</td>
                    <td>{it.startDate ? new Date(it.startDate).toLocaleString('sk-SK') : ''}</td>
                    <td>{it.endDate ? new Date(it.endDate).toLocaleString('sk-SK') : ''}</td>
                    <td><span className={it.isActive?styles.statusActive:styles.statusInactive}>{it.isActive? 'Áno':'Nie'}</span></td>
                    <td>
                      {isAdminView ? (
                        <>
                          <button className={`${styles.editButton} ${styles.primary}`} onClick={()=>openEdit(it)}>Upraviť</button>
                          {it.enrollmentType === 'year' && (
                            <button className={styles.editButton} onClick={()=>{ setShowStudentsFor(it); loadYearConfirmations(it.period?.periodId, it.yearOfStudy); }}>Študenti</button>
                          )}
                          {it.enrollmentType === 'subject' && (
                            <button className={styles.editButton} onClick={()=>{ setShowSubjectsFor(it); loadSubjectsForEnrollment(it); }}>Predmety</button>
                          )}
                          {it.enrollmentType === 'schedule_unit' && (
                            <button className={styles.editButton} onClick={()=>{ setShowScheduleFor(it); loadScheduleUnitsForEnrollment(it); }}>Rozvrh</button>
                          )}
                          <button className={styles.toggleButton} onClick={()=>toggle(it)}>{it.isActive? 'Deaktivovať':'Aktivovať'}</button>
                          <button className={styles.deleteButton} onClick={()=>remove(it.enrollmentId)}>Odstrániť</button>
                        </>
                      ) : (
                        <span style={{ color: '#666' }}>Čítanie</span>
                      )}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}

          {showForm && (
            <div className={styles.formWrapper}>
              <h4>{editing? 'Upraviť zápis':'Vytvoriť zápis'}</h4>
              <form onSubmit={submitForm}>
                <label>Názov*<input required value={form.name} onChange={(e)=>setForm({...form, name: e.target.value})} /></label>
                <label>Typ<select value={form.enrollmentType} onChange={(e)=>setForm({...form, enrollmentType: e.target.value})}>
                  <option value='year'>Študijný zápis</option>
                  <option value='subject'>Zápis predmetov</option>
                  <option value='schedule_unit'>Zápis rozvrhových jednotiek</option>
                </select></label>
                <label>Rok štúdia<input type='number' value={form.yearOfStudy} onChange={(e)=>setForm({...form, yearOfStudy: e.target.value})} /></label>
                <label>Program<select value={form.programId||''} onChange={(e)=>setForm({...form, programId: e.target.value || ''})}>
                  <option value=''>-- žiadny --</option>
                  {programs.map(p=> <option key={p.programId} value={p.programId}>{p.name}</option>)}
                </select></label>
                <label>Fakulta<select value={form.facultyId||''} onChange={(e)=>setForm({...form, facultyId: e.target.value || ''})}>
                  <option value=''>-- žiadna --</option>
                  {faculties.map(f=> <option key={f.facultyId} value={f.facultyId}>{f.name}</option>)}
                </select></label>
                <label>Začiatok<input type='datetime-local' required value={form.startDate} onChange={(e)=>setForm({...form, startDate: e.target.value})} /></label>
                <label>Koniec<input type='datetime-local' required value={form.endDate} onChange={(e)=>setForm({...form, endDate: e.target.value})} /></label>
                  <div className={styles.formRowFull}>
                    <span className={styles.checkboxText}>Aktívne</span>
                    <input type="checkbox" className={styles.rightCheckbox} checked={form.isActive || false} onChange={(e)=>setForm({...form, isActive: e.target.checked})} />
                  </div>
                  <div className={styles.formRowFull} style={{display:'flex', justifyContent:'flex-end'}}>
                    <button type='submit' className={styles.submitButton}>{editing? 'Uložiť':'Vytvoriť'}</button>
                    <button type='button' className={styles.cancelButton} onClick={()=>{ setShowForm(false); setEditing(null); }}>Zrušiť</button>
                  </div>
              </form>
            </div>
          )}

          {showStudentsFor && (
            <div style={{ marginTop: 12, padding: 12, border: '1px solid #e6e6e6', borderRadius: 6, background: '#fff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>Zoznam zapísaných študentov ({showStudentsFor.name})</strong>
                <div>
                  <button className={styles.cancelButton} onClick={()=>{ setShowStudentsFor(null); setEnrolledStudents([]); }}>Zavrieť</button>
                </div>
              </div>
              <div style={{ marginTop: 8 }}>
                <table className={styles.table}>
                  <thead>
                    <tr><th>Študent</th><th>Číslo</th><th>Rok</th><th>Semestr</th><th>Potvrdené</th><th>Poznámka</th><th>Akcie</th></tr>
                  </thead>
                  <tbody>
                    {enrolledStudents.length===0 ? <tr><td colSpan={7} style={{ textAlign:'center', padding: '1rem' }}>Žiadne záznamy</td></tr> : enrolledStudents.map(s=> (
                      <tr key={s.enrollmentId}>
                        <td>{s.studentName}</td>
                        <td>{s.studentNumber}</td>
                        <td>{s.targetYearOfStudy}</td>
                        <td>{s.targetSemester}</td>
                        <td>
                              {s.approvedAt || s.status === 'confirmed' ? (
                            <div style={{ display: 'flex', flexDirection: 'column' }}>
                              <span style={{ fontWeight: 600, color: '#0a7d3a' }}>Schválené</span>
                              <small style={{ color: '#444' }}>{s.approvedBy ? (s.approvedBy.name || s.approvedBy.username || s.approvedBy.userName || s.approvedBy.username) : ''} • {fmt(s.approvedAt)}</small>
                            </div>
                          ) : (
                            <div>
                              <span style={{ padding: '4px 8px', borderRadius: 10, background: s.status === 'confirmed' ? '#d4f5d9' : '#fff3cd', color: s.status === 'confirmed' ? '#0a7d3a' : '#7a4a00' }}>{s.status ?? ''}</span>
                              <div style={{ fontSize: '0.85rem', color: '#666' }}>{s.confirmedAt ? fmt(s.confirmedAt) : ''}</div>
                            </div>
                          )}
                        </td>
                            <td>{s.notes}</td>
                            <td>
                              {isAdminView ? (
                                (s.approvedAt || s.status === 'confirmed') ? (
                                  <button className={styles.deleteButton} onClick={()=>{ console.log('Unapprove clicked', s.enrollmentId); unapproveYearEnrollment(s.enrollmentId); }}>Zrušiť</button>
                                ) : (
                                  <button className={styles.editButton} onClick={()=>{ console.log('Approve clicked', s.enrollmentId); approveYearEnrollment(s.enrollmentId); }}>Schváliť</button>
                                )
                              ) : <span style={{ color: '#666' }}>{s.status}</span>}
                            </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            </div>
          )}

          {showScheduleFor && (
            <div style={{ marginTop: 12, padding: 12, border: '1px solid #e6e6e6', borderRadius: 6, background: '#fff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>Rozvrhové jednotky pre zápis ({showScheduleFor.name})</strong>
                <div>
                  <button className={styles.cancelButton} onClick={()=>{ setShowScheduleFor(null); setScheduleUnitsForEnrollment([]); setScheduleUnitStudents([]); setCurrentScheduleUnitIdForStudents(null); }}>Zavrieť</button>
                </div>
              </div>
              <div style={{ marginTop: 8 }}>
                <table className={styles.table}>
                  <thead><tr><th>Kód</th><th>Predmet</th><th>Typ</th><th>Čas</th><th>Miesto</th><th>Počet</th><th>Akcie</th></tr></thead>
                  <tbody>
                    {scheduleUnitsForEnrollment.length===0 ? <tr><td colSpan={7} style={{ textAlign:'center', padding: '1rem' }}>Žiadne rozvrhové jednotky</td></tr> : scheduleUnitsForEnrollment.map((u:any)=> (
                      <tr key={u.scheduleUnitId}>
                        <td>{u.subjectCode}</td>
                        <td>{u.subjectName}</td>
                        <td>{u.type}</td>
                        <td>{u.dayOfWeek} {u.startTime}-{u.endTime}</td>
                        <td>{u.roomName}</td>
                        <td>{u.enrolledCount}</td>
                        <td><button className={styles.editButton} onClick={()=>loadStudentsForScheduleUnit(u.scheduleUnitId)}>Študenti</button></td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {currentScheduleUnitIdForStudents && (
                <div style={{ marginTop: 12 }}>
                  <h4>Zoznam študentov pre jednotku {(() => {
                    const u = scheduleUnitsForEnrollment.find((x:any) => x.scheduleUnitId === currentScheduleUnitIdForStudents);
                    return u ? `${u.subjectCode || ''} ${u.subjectName || ''}` : '';
                  })()}</h4>
                  <table className={styles.table}>
                    <thead><tr><th>Študent</th><th>Číslo</th><th>Priradené</th><th>Schválené</th><th>Akcie</th></tr></thead>
                    <tbody>
                      {(!scheduleUnitStudents || scheduleUnitStudents.length===0) ? (
                        <tr><td colSpan={5} style={{ textAlign:'center', padding: '1rem' }}>Žiadne záznamy</td></tr>
                      ) : (
                        scheduleUnitStudents.map((s:any)=> (
                          <tr key={s.enrollmentId}>
                            <td>{s.studentName}</td>
                            <td>{s.studentNumber}</td>
                            <td>{s.enrolledAt? fmt(s.enrolledAt): ''}</td>
                            <td>{s.approvedAt? (<strong style={{color:'#0a7d3a'}}>Schválené • {fmt(s.approvedAt)}</strong>): 'Nie'}</td>
                            <td>
                              {isAdminView ? (
                                s.approvedAt ? (
                                  <button className={styles.deleteButton} onClick={()=>unapproveScheduleEnrollment(s.enrollmentId)}>Zrušiť</button>
                                ) : (
                                  <button className={styles.editButton} onClick={()=>approveScheduleEnrollment(s.enrollmentId)}>Schváliť</button>
                                )
                              ) : <span style={{color:'#666'}}>{s.approvedAt? 'Schválené':'Nie'}</span>}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          {showSubjectsFor && (
            <div style={{ marginTop: 12, padding: 12, border: '1px solid #e6e6e6', borderRadius: 6, background: '#fff' }}>
              <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center' }}>
                <strong>Predmety pre zápis ({showSubjectsFor.name})</strong>
                <div>
                  <button className={styles.cancelButton} onClick={()=>{ setShowSubjectsFor(null); setSubjectsForEnrollment([]); setSubjectStudents([]); setCurrentSubjectIdForStudents(null); }}>Zavrieť</button>
                </div>
              </div>
              <div style={{ marginTop: 8 }}>
                <table className={styles.table}>
                  <thead><tr><th>Kód</th><th>Názov</th><th>Rok</th><th>Semestr</th><th>Akcie</th></tr></thead>
                  <tbody>
                    {subjectsForEnrollment.length===0 ? <tr><td colSpan={5} style={{ textAlign:'center', padding: '1rem' }}>Žiadne predmety</td></tr> : subjectsForEnrollment.map((sub:any)=> (
                      <tr key={sub.subjectId}>
                        <td>{sub.code}</td>
                        <td>{sub.name}</td>
                        <td>{sub.year}</td>
                        <td>{sub.semester}</td>
                        <td>
                          <button className={styles.editButton} onClick={()=>loadStudentsForSubject(sub.subjectId, showSubjectsFor?.period?.periodId)}>Študenti</button>
                        </td>
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>

              {currentSubjectIdForStudents && (
                <div style={{ marginTop: 12 }}>
                  <h4>Zoznam študentov pre predmet {(() => {
                    const sub = subjectsForEnrollment.find((x:any) => x.subjectId === currentSubjectIdForStudents);
                    return sub ? `${sub.code || ''} ${sub.name || ''}` : '';
                  })()}</h4>
                  <table className={styles.table}>
                    <thead><tr><th>Študent</th><th>Číslo</th><th>Rok</th><th>Semestr</th><th>Schválené</th><th>Akcie</th></tr></thead>
                    <tbody>
                      {(!subjectStudents || subjectStudents.length===0) ? (
                        <tr><td colSpan={6} style={{ textAlign:'center', padding: '1rem' }}>Žiadne záznamy</td></tr>
                      ) : (
                        subjectStudents.map((s:any)=> (
                          <tr key={s.studentId}>
                            <td>{s.name}</td>
                            <td>{s.studentNumber}</td>
                            <td>{s.currentYear}</td>
                            <td>{s.currentSemester}</td>
                            <td>{s.approvedAt ? (<div><strong style={{color:'#0a7d3a'}}>Schválené</strong><div style={{fontSize:'0.85rem'}}>{fmt(s.approvedAt)}</div></div>) : (<span>Nie</span>)}</td>
                            <td>
                              {isAdminView ? (
                                s.approvedAt ? (
                                  <button className={styles.deleteButton} onClick={()=>unapproveSubjectStudent(currentSubjectIdForStudents || '', s.studentId, s.periodId || showSubjectsFor?.period?.periodId)}>Zrušiť</button>
                                ) : (
                                  <button className={styles.editButton} onClick={()=>approveSubjectStudent(currentSubjectIdForStudents || '', s.studentId, s.periodId || showSubjectsFor?.period?.periodId)}>Schváliť</button>
                                )
                              ) : <span style={{color:'#666'}}>{s.approvedAt? 'Schválené':'Nie'}</span>}
                            </td>
                          </tr>
                        ))
                      )}
                    </tbody>
                  </table>
                </div>
              )}
            </div>
          )}

          <ConfirmModal
            isOpen={!!confirmState?.isOpen}
            title={confirmState?.title || ''}
            message={confirmState?.message || ''}
            onConfirm={() => { if (confirmState?.onConfirm) confirmState.onConfirm(); else setConfirmState({ isOpen: false }); }}
            onCancel={() => { if (confirmState?.onCancel) confirmState.onCancel(); else setConfirmState({ isOpen: false }); }}
            confirmText={confirmState?.confirmText}
            cancelText={confirmState?.cancelText}
            type={confirmState?.type}
          />
          <LoadingModal isOpen={processing} message={processingMessage} />
          <ErrorModal isOpen={errorOpen} message={errorMessage} onClose={closeError} />
        </div>
      </div>
    </div>
  );
};
export default EnrollmentModal;
