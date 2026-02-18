import React, { useState, useEffect } from "react";
import { useNavigate, useParams, useSearchParams } from "react-router-dom";
import styles from "./AdminRoomScheduleBody.module.css";
import {
  Save,
  XCircle,
  ArrowLeft,
} from "lucide-react";
import type { BackendScheduleUnit } from "../types/Subject";
import type { Subject } from "../types/Subject";
import type { Teacher } from "../types/User";
import type { Room } from "../types/Faculty";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";
import ErrorModal from "./ErrorModal";

const API_BASE_URL = "http://localhost:8080/admin";

// Helper function to get auth headers
const getAuthHeaders = () => {
  const token = localStorage.getItem('token');
  return {
    'Content-Type': 'application/json',
    'Authorization': token ? `Bearer ${token}` : ''
  };
};

const days = ["Monday", "Tuesday", "Wednesday", "Thursday", "Friday"];
const types = ["P", "C", "L", "S"];

// Fixed time slots based on university schedule
const timeSlots = [
  { value: "07:30", label: "07:30 (Period 1 start)" },
  { value: "09:10", label: "09:10 (Period 2 start)" },
  { value: "10:50", label: "10:50 (Period 3 start)" },
  { value: "13:30", label: "13:30 (Period 4 start)" },
  { value: "15:10", label: "15:10 (Period 5 start)" },
  { value: "16:50", label: "16:50 (Period 6 start)" },
];

const endTimeSlots = [
  { value: "09:00", label: "09:00 (Period 1 end)" },
  { value: "10:40", label: "10:40 (Period 2 end)" },
  { value: "12:20", label: "12:20 (Period 3 end)" },
  { value: "15:00", label: "15:00 (Period 4 end)" },
  { value: "16:40", label: "16:40 (Period 5 end)" },
  { value: "18:20", label: "18:20 (Period 6 end)" },
];

export const AdminRoomScheduleBody: React.FC = () => {
  const navigate = useNavigate();
  const { roomId } = useParams<{ roomId: string }>();
  const [searchParams] = useSearchParams();

  const [room, setRoom] = useState<Room | null>(null);
  const [scheduleUnits, setScheduleUnits] = useState<BackendScheduleUnit[]>([]);
  const [periods, setPeriods] = useState<{ periodId: string; name: string }[]>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string | null>(searchParams.get('periodId') || null);
  const [showAddForm, setShowAddForm] = useState(false);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [newUnit, setNewUnit] = useState({
    subjectId: "",
    teacherId: "",
    dayOfWeek: "Monday",
    startTime: "07:30",
    endTime: "09:00",
    type: "P",
    notes: ""
  });

  // Modal states
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Načítavam...");
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [confirmModalData, setConfirmModalData] = useState({
    title: "",
    message: "",
    onConfirm: () => {},
  });
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorModalData, setErrorModalData] = useState({
    title: "",
    message: "",
    type: "error" as "error" | "warning" | "success",
  });

  useEffect(() => {
    if (roomId) {
      fetchRoomData(roomId);
      fetchScheduleUnitsForRoom(roomId);
      fetchPeriods();
      fetchSubjects();
      fetchTeachers();
    }
  }, [roomId]);

  // Also fetch periods on mount in case roomId isn't set yet when component mounts
  useEffect(() => {
    fetchPeriods();
    // sync selectedPeriodId from URL if present
    const periodFromUrl = searchParams.get('periodId');
    if (periodFromUrl) setSelectedPeriodId(periodFromUrl);
  }, []);

  // keep selectedPeriodId in sync if query param changes later
  useEffect(() => {
    const p = searchParams.get('periodId');
    if (p && p !== selectedPeriodId) setSelectedPeriodId(p);
  }, [searchParams]);

  const fetchPeriods = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/periods`, { headers: getAuthHeaders() });
      if (response.ok) {
        const data = await response.json();
        setPeriods(data.map((p: any) => ({ periodId: p.periodId, name: p.name })));
        // if no selected period in state, try active
        if (!selectedPeriodId) {
          const activeRes = await fetch(`${API_BASE_URL}/periods/active`, { headers: getAuthHeaders() });
          if (activeRes.ok) {
            const active = await activeRes.json();
            if (active && active.periodId) setSelectedPeriodId(active.periodId);
          }
        }
      }
    } catch (e) {
      console.error('Failed to fetch periods', e);
    }
  };

  // Auto-open form when URL has parameters from modal
  useEffect(() => {
    const day = searchParams.get('day');
    const start = searchParams.get('start');
    const end = searchParams.get('end');
    const editId = searchParams.get('editId');
    const periodFromUrl = searchParams.get('periodId');

    // If URL contains a period, apply it so the add form shows the intended period
    if (periodFromUrl) setSelectedPeriodId(periodFromUrl);

    if (day && start && end) {
      // Pre-fill form with day and time from modal click
      setNewUnit(prev => ({
        ...prev,
        dayOfWeek: day,
        startTime: start,
        endTime: end
      }));
      setShowAddForm(true);
    } else if (editId) {
      // Load existing schedule unit for editing
      const unitToEdit = scheduleUnits.find(u => u.scheduleUnitId === editId);
      if (unitToEdit) {
        const startTime = new Date(unitToEdit.startTime).toLocaleTimeString('en-US', {
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
        });
        const endTime = new Date(unitToEdit.endTime).toLocaleTimeString('en-US', {
          hour12: false,
          hour: '2-digit',
          minute: '2-digit',
        });
        setNewUnit({
          subjectId: unitToEdit.subject.subjectId,
          teacherId: unitToEdit.teacher.teacherId,
          dayOfWeek: unitToEdit.dayOfWeek,
          startTime: startTime,
          endTime: endTime,
          type: unitToEdit.type || "P",
          notes: unitToEdit.notes || ""
        });
        // ensure period dropdown reflects the unit's period when editing
        try {
          const unitPeriodId = (unitToEdit as any).period?.periodId;
          if (unitPeriodId) setSelectedPeriodId(unitPeriodId);
        } catch (e) {
          // ignore
        }
        setShowAddForm(true);
      }
    }
  }, [searchParams, scheduleUnits]);

  const fetchRoomData = async (id: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/rooms/${id}`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setRoom(data);
      }
    } catch (error) {
      console.error("Error fetching room:", error);
    }
  };

  const fetchScheduleUnitsForRoom = async (id: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/schedule-units/room/${id}`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setScheduleUnits(data);
      }
    } catch (error) {
      console.error("Error fetching schedule units:", error);
    }
  };

  const fetchSubjects = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/subjects`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setSubjects(data);
      }
    } catch (error) {
      console.error("Error fetching subjects:", error);
    }
  };

  const fetchTeachers = async () => {
    try {
      const response = await fetch("http://localhost:8080/admin/users/teachers", {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setTeachers(data);
      }
    } catch (error) {
      console.error("Error fetching teachers:", error);
    }
  };

  // Map schedule units to the nearest time slot for display
  const unitsMap = React.useMemo(() => {
    const map = new Map<string, BackendScheduleUnit[]>();
    const slotMinutes = timeSlots.map((s) => {
      const [h, m] = s.value.split(":").map((t) => parseInt(t, 10));
      return h * 60 + m;
    });

    scheduleUnits.forEach((u) => {
      if (!u.startTime || !u.dayOfWeek) return;

      // normalize day name to Title Case (e.g., "Tuesday")
      const rawDay = String(u.dayOfWeek || "").trim();
      const day = rawDay ? rawDay.charAt(0).toUpperCase() + rawDay.slice(1).toLowerCase() : rawDay;

      const d = new Date(u.startTime);
      if (isNaN(d.getTime())) return;

      // compute both local and UTC minutes to be robust against timezone differences
      const localStartMin = d.getHours() * 60 + d.getMinutes();
      const utcStartMin = d.getUTCHours() * 60 + d.getUTCMinutes();

      const chooseAndAssign = (startMin: number) => {
        // find closest slot index
        let bestIndex = 0;
        let bestDiff = Math.abs(startMin - slotMinutes[0]);
        for (let i = 1; i < slotMinutes.length; i++) {
          const diff = Math.abs(startMin - slotMinutes[i]);
          if (diff < bestDiff) {
            bestDiff = diff;
            bestIndex = i;
          }
        }

        const slotValue = timeSlots[bestIndex].value;
        const key = `${slotValue}|${day}`;
        if (!map.has(key)) map.set(key, []);
        // avoid pushing same unit twice
        const arr = map.get(key)!;
        if (!arr.some((x) => x.scheduleUnitId === u.scheduleUnitId)) arr.push(u);
      };

      // assign by both interpretations
      chooseAndAssign(localStartMin);
      chooseAndAssign(utcStartMin);
    });

    return map;
  }, [scheduleUnits]);

  // Debug: log computed keys to help diagnose missing units
  useEffect(() => {
    try {
      console.log("RoomSchedule: unitsMap keys:", Array.from(unitsMap.keys()));
    } catch (e) {
      // ignore
    }
  }, [unitsMap]);

  const handleAddScheduleUnit = async () => {
    if (!newUnit.subjectId || !newUnit.teacherId || !roomId) {
      setErrorModalData({
        title: "Chýbajúce údaje",
        message: "Prosím vyplňte povinné polia (Predmet a Učiteľ).",
        type: "warning",
      });
      setShowErrorModal(true);
      return;
    }

    setConfirmModalData({
      title: "Potvrdiť pridanie rozvrhu",
      message: "Naozaj chcete pridať tento rozvrh?",
      onConfirm: () => performAddScheduleUnit(),
    });
    setShowConfirmModal(true);
  };

  const performAddScheduleUnit = async () => {
    setShowConfirmModal(false);

    try {
      const payload: any = {
        subjectId: newUnit.subjectId,
        teacherId: newUnit.teacherId,
        roomId: roomId,
        dayOfWeek: newUnit.dayOfWeek,
        startTime: `1970-01-01 ${newUnit.startTime}:00`,
        endTime: `1970-01-01 ${newUnit.endTime}:00`,
        type: newUnit.type,
        notes: newUnit.notes || null
      };
      // prefer explicit selection in the form, fallback to URL param
      const periodToUse = selectedPeriodId || searchParams.get('periodId');
      if (periodToUse) payload.periodId = periodToUse;

      setLoadingMessage("Pridávam rozvrh...");
      setShowLoadingModal(true);

      const response = await fetch(`${API_BASE_URL}/schedule-units`, {
        method: "POST",
        headers: getAuthHeaders(),
        body: JSON.stringify(payload)
      });

      setShowLoadingModal(false);

      if (response.ok) {
        setErrorModalData({
          title: "Úspech",
          message: "Rozvrh bol úspešne pridaný!",
          type: "success",
        });
        setShowErrorModal(true);
        
        // Navigate after modal closes
        setTimeout(() => {
          navigate("/admin/rooms");
        }, 1500);
      } else {
        const errorData = await response.json().catch(() => null);
        const errorMessage = errorData?.error || errorData?.details || await response.text();
        
        setErrorModalData({
          title: "Chyba pri pridávaní",
          message: errorMessage || "Nepodarilo sa pridať rozvrh.",
          type: "error",
        });
        setShowErrorModal(true);
      }
    } catch (error) {
      console.error("Error adding schedule unit:", error);
      setShowLoadingModal(false);
      
      setErrorModalData({
        title: "Chyba pripojenia",
        message: "Chyba pri pridávaní rozvrhu. Skontrolujte prosím pripojenie k serveru.",
        type: "error",
      });
      setShowErrorModal(true);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.topSection}>
        <button
          className={styles.backBtn}
          onClick={() => navigate("/admin/rooms")}
        >
          <ArrowLeft /> Späť na zoznam miestností
        </button>
        <h1 className={styles.heading}>
          Rozvrh miestnosti: {room?.name || ""}
        </h1>
        <p className={styles.subheading}>
          Spravujte rozvrh pre túto miestnosť.
        </p>
      </div>

      <div className={styles.scheduleSection}>
        {/* Add new schedule unit form - shown when URL has day/time params */}
        {showAddForm && (
          <div className={styles.addScheduleForm}>
            <h3>Nová rozvrh jednotka</h3>
            <label>Obdobie</label>
            <select
              value={selectedPeriodId || ''}
              onChange={(e) => setSelectedPeriodId(e.target.value || null)}
            >
              <option value="">Aktuálne (vybrať automaticky)</option>
              {periods.map((p) => (
                <option key={p.periodId} value={p.periodId}>{p.name}</option>
              ))}
            </select>
            
            <label>Predmet *</label>
            <select
              value={newUnit.subjectId}
              onChange={(e) => setNewUnit({...newUnit, subjectId: e.target.value})}
              required
            >
              <option value="">-- Vyberte predmet --</option>
              {subjects.map((s) => (
                <option key={s.subjectId} value={s.subjectId}>
                  {s.name}
                </option>
              ))}
            </select>

            <label>Učiteľ *</label>
            <select
              value={newUnit.teacherId}
              onChange={(e) => setNewUnit({...newUnit, teacherId: e.target.value})}
              required
            >
              <option value="">-- Vyberte učiteľa --</option>
              {teachers.map((t) => (
                <option key={t.teacherId} value={t.teacherId}>
                  {t.name}
                </option>
              ))}
            </select>

            <label>Deň v týždni</label>
            <select
              value={newUnit.dayOfWeek}
              onChange={(e) => setNewUnit({...newUnit, dayOfWeek: e.target.value})}
            >
              {days.map((d) => (
                <option key={d} value={d}>
                  {d}
                </option>
              ))}
            </select>

            <label>Začiatok</label>
            <select
              value={newUnit.startTime}
              onChange={(e) => setNewUnit({...newUnit, startTime: e.target.value})}
            >
              {timeSlots.map((slot) => (
                <option key={slot.value} value={slot.value}>
                  {slot.label}
                </option>
              ))}
            </select>

            <label>Koniec</label>
            <select
              value={newUnit.endTime}
              onChange={(e) => setNewUnit({...newUnit, endTime: e.target.value})}
            >
              {endTimeSlots.map((slot) => (
                <option key={slot.value} value={slot.value}>
                  {slot.label}
                </option>
              ))}
            </select>

            <label>Typ</label>
            <select
              value={newUnit.type}
              onChange={(e) => setNewUnit({...newUnit, type: e.target.value})}
            >
              {types.map((t) => (
                <option key={t} value={t}>
                  {t}
                </option>
              ))}
            </select>

            <label>Poznámky</label>
            <textarea
              value={newUnit.notes}
              onChange={(e) => setNewUnit({...newUnit, notes: e.target.value})}
              placeholder="Voliteľné poznámky..."
              rows={3}
            />

            <div className={styles.formActions}>
              <button
                type="button"
                className={styles.saveBtn}
                onClick={handleAddScheduleUnit}
              >
                <Save /> Pridať rozvrh
              </button>
              <button
                type="button"
                className={styles.cancelBtn}
                onClick={() => navigate("/admin/rooms")}
              >
                <XCircle /> Zrušiť
              </button>
            </div>
          </div>
        )}
      </div>

      {/* Modals */}
      <LoadingModal isOpen={showLoadingModal} message={loadingMessage} />
      
      <ConfirmModal
        isOpen={showConfirmModal}
        title={confirmModalData.title}
        message={confirmModalData.message}
        onConfirm={confirmModalData.onConfirm}
        onCancel={() => setShowConfirmModal(false)}
      />
      
      <ErrorModal
        isOpen={showErrorModal}
        title={errorModalData.title}
        message={errorModalData.message}
        type={errorModalData.type}
        onClose={() => setShowErrorModal(false)}
      />
    </div>
  );
};
