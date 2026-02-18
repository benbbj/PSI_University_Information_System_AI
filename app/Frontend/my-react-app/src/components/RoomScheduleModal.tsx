import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import styles from './RoomScheduleModal.module.css';
import type { Room } from '../types/Faculty';
import type { BackendScheduleUnit } from '../types/Subject';
import LoadingModal from './LoadingModal';
import ConfirmModal from './ConfirmModal';
import ErrorModal from './ErrorModal';

interface RoomScheduleModalProps {
  room: Room;
  onClose: () => void;
}

const RoomScheduleModal: React.FC<RoomScheduleModalProps> = ({ room, onClose }) => {
  const navigate = useNavigate();
  const [scheduleUnits, setScheduleUnits] = useState<BackendScheduleUnit[]>([]);
  const [periods, setPeriods] = useState<{ periodId: string; name: string }[]>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);
  
  const [editorOpen, setEditorOpen] = useState<boolean>(false);
  const [editorMode, setEditorMode] = useState<'create' | 'edit' | null>(null);
  const [editorParams, setEditorParams] = useState<any>(null);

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

  const timeSlots = [
    { start: '07:30', end: '09:00', label: '07:30 - 09:00' },
    { start: '09:10', end: '10:40', label: '09:10 - 10:40' },
    { start: '10:50', end: '12:20', label: '10:50 - 12:20' },
    { start: '13:30', end: '15:00', label: '13:30 - 15:00' },
    { start: '15:10', end: '16:40', label: '15:10 - 16:40' },
    { start: '16:50', end: '18:20', label: '16:50 - 18:20' },
  ];

  const days = ['Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday'];

  const fetchScheduleUnits = async () => {
    setLoading(true);
    try {
      const token = localStorage.getItem('token');
      if (!room || !room.roomId) {
        setScheduleUnits([]);
        return;
      }
      // Request schedule units for this room from the backend endpoint.
      // If a period is selected, pass it explicitly so we load units from that period.
      const url = selectedPeriodId
        ? `http://localhost:8080/admin/schedule-units/room/${room.roomId}?periodId=${selectedPeriodId}`
        : `http://localhost:8080/admin/schedule-units/room/${room.roomId}`;

      const response = await fetch(url, {
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data: BackendScheduleUnit[] = await response.json();
        setScheduleUnits(data);
      }
    } catch (error) {
      console.error('Error fetching schedule units:', error);
    } finally {
      setLoading(false);
    }
  };

  const fetchPeriods = async () => {
    try {
      const token = localStorage.getItem('token');
      const res = await fetch('http://localhost:8080/admin/periods', {
        headers: { 'Authorization': `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setPeriods(data.map((p: any) => ({ periodId: p.periodId, name: p.name })));
        // if nothing selected, try to get active
        const activeRes = await fetch('http://localhost:8080/admin/periods/active', {
          headers: { 'Authorization': `Bearer ${token}` },
        });
        if (activeRes.ok) {
          const active = await activeRes.json();
          if (active && active.periodId) setSelectedPeriodId(active.periodId);
        } else if (!selectedPeriodId && data && data.length) {
          setSelectedPeriodId(data[0].periodId);
        }
      }
    } catch (e) {
      console.error('Failed to fetch periods', e);
    }
  };

  // Fetch available periods when the room/modal opens
  useEffect(() => {
    fetchPeriods();
  }, [room.roomId]);

  // Fetch schedule units when room or selected period changes
  useEffect(() => {
    fetchScheduleUnits();

    const handleFocus = () => {
      fetchScheduleUnits();
    };

    window.addEventListener('focus', handleFocus);
    return () => window.removeEventListener('focus', handleFocus);
  }, [room.roomId, selectedPeriodId]);

  const handleDeleteUnit = (unitId: string, e: React.MouseEvent) => {
    e.stopPropagation();
    setConfirmModalData({
      title: "Odstrániť rozvrh",
      message: "Naozaj chcete odstrániť tento rozvrh? Táto akcia je nevratná.",
      onConfirm: () => performDeleteUnit(unitId),
    });
    setShowConfirmModal(true);
  };

  const performDeleteUnit = async (unitId: string) => {
    setShowConfirmModal(false);

    try {
      const token = localStorage.getItem('token');
      
      setLoadingMessage("Odstraňujem rozvrh...");
      setShowLoadingModal(true);

      const response = await fetch(`http://localhost:8080/admin/schedule-units/${unitId}`, {
        method: 'DELETE',
        headers: {
          'Authorization': `Bearer ${token}`,
        },
      });

      setShowLoadingModal(false);

      if (response.ok) {
        setErrorModalData({
          title: "Úspech",
          message: "Rozvrh bol úspešne odstránený.",
          type: "success",
        });
        setShowErrorModal(true);
        fetchScheduleUnits();
      } else {
        setErrorModalData({
          title: "Chyba",
          message: "Nepodarilo sa odstrániť rozvrh.",
          type: "error",
        });
        setShowErrorModal(true);
      }
    } catch (error) {
      console.error('Error deleting schedule unit:', error);
      setShowLoadingModal(false);
      setErrorModalData({
        title: "Chyba pripojenia",
        message: "Chyba pri odstraňovaní rozvrhu.",
        type: "error",
      });
      setShowErrorModal(true);
    }
  };

  const handleCellClick = (day: string, slot: { start: string; end: string }) => {
    // Navigate to full-page schedule editor with prefilled day/time and selected period
    try {
      const params = new URLSearchParams();
      params.set('day', day);
      params.set('start', slot.start);
      params.set('end', slot.end);
      if (selectedPeriodId) params.set('periodId', selectedPeriodId);
      // Close modal and navigate to the room schedule page which will open the add form
      onClose();
      navigate(`/admin/rooms/${room.roomId}/schedule?${params.toString()}`);
    } catch (e) {
      // Fallback to in-modal editor if navigation fails
      setEditorMode('create');
      setEditorParams({ day, start: slot.start, end: slot.end });
      setEditorOpen(true);
    }
  };

  const handleEditClick = (unit: BackendScheduleUnit, e: React.MouseEvent) => {
    e.stopPropagation();
    // Navigate to full-page schedule editor for editing this unit
    try {
      const params = new URLSearchParams();
      params.set('editId', unit.scheduleUnitId);
      if (selectedPeriodId) params.set('periodId', selectedPeriodId);
      onClose();
      navigate(`/admin/rooms/${room.roomId}/schedule?${params.toString()}`);
    } catch (err) {
      // fallback to in-modal editor
      setEditorMode('edit');
      setEditorParams({ editId: unit.scheduleUnitId });
      setEditorOpen(true);
    }
  };

  const getScheduleUnitForSlot = (day: string, timeSlot: { start: string; end: string }) => {
    // assign by nearest slot for robustness (handles timezone / mock DB times)
    const slotMinutes = timeSlots.map((s) => {
      const [h, m] = s.start.split(':').map((t) => parseInt(t, 10));
      return h * 60 + m;
    });

    const normalizedDay = day.charAt(0).toUpperCase() + day.slice(1).toLowerCase();

    return scheduleUnits.find((unit) => {
      try {
        const rawDay = String(unit.dayOfWeek || '');
        const unitDay = rawDay ? rawDay.charAt(0).toUpperCase() + rawDay.slice(1).toLowerCase() : rawDay;
        if (unitDay !== normalizedDay) return false;

        const d = new Date(unit.startTime);
        if (isNaN(d.getTime())) return false;

        const localMin = d.getHours() * 60 + d.getMinutes();
        const utcMin = d.getUTCHours() * 60 + d.getUTCMinutes();

        const chooseIndex = (startMin: number) => {
          let bestIndex = 0;
          let bestDiff = Math.abs(startMin - slotMinutes[0]);
          for (let i = 1; i < slotMinutes.length; i++) {
            const diff = Math.abs(startMin - slotMinutes[i]);
            if (diff < bestDiff) {
              bestDiff = diff;
              bestIndex = i;
            }
          }
          return { bestIndex, bestDiff };
        };

        const local = chooseIndex(localMin);
        const utc = chooseIndex(utcMin);

        // prefer local mapping, but accept utc if it's a better match
        const chosenIndex = local.bestDiff <= utc.bestDiff ? local.bestIndex : utc.bestIndex;

        const chosenSlot = timeSlots[chosenIndex];
        const matches = chosenSlot.start === timeSlot.start;
        // debug
        // console.log(`Unit ${unit.scheduleUnitId} local:${localMin} utc:${utcMin} -> slot ${chosenSlot.start} matches ${timeSlot.start}: ${matches}`);
        return matches;
      } catch (e) {
        return false;
      }
    });
  };

  return (
    <div className={styles.overlay} onClick={onClose}>
      <div className={styles.modal} onClick={(e) => e.stopPropagation()}>
        <div className={styles.header}>
          <div className={styles.titleSection}>
            <h2>📅 Rozvrh miestnosti: {room.name}</h2>
            <p className={styles.subtitle}>Kapacita: {room.capacity} miest</p>
          </div>
          <div className={styles.periodSelector}>
            <label htmlFor="period-select">Obdobie:</label>
            <select
              id="period-select"
              value={selectedPeriodId || ''}
              onChange={(e) => { setSelectedPeriodId(e.target.value || null); }}
            >
              <option value="">Aktuálne (výber automaticky)</option>
              {periods.map((p) => (
                <option key={p.periodId} value={p.periodId}>{p.name}</option>
              ))}
            </select>
          </div>
          <div className={styles.actions}>
            <button className={styles.refreshBtn} onClick={fetchScheduleUnits} disabled={loading}>
              {loading ? '⏳' : '🔄'} Obnoviť
            </button>
            <button className={styles.closeBtn} onClick={onClose}>
              ✕
            </button>
          </div>
        </div>

        <div className={styles.scheduleGrid}>
          <div className={styles.gridHeader}>
            <div className={styles.cornerCell}>Deň / Čas</div>
            {timeSlots.map((slot) => (
              <div key={slot.start} className={styles.timeCell}>
                {slot.label}
              </div>
            ))}
          </div>

          {days.map((day) => (
            <div key={day} className={styles.gridRow}>
              <div className={styles.dayCell}>{day}</div>
              {timeSlots.map((slot) => {
                const unit = getScheduleUnitForSlot(day, slot);
                return (
                  <div 
                    key={`${day}-${slot.start}`} 
                    className={`${styles.scheduleCell} ${!unit ? styles.emptyCellClickable : ''}`}
                    onClick={() => !unit && handleCellClick(day, slot)}
                  >
                    {unit ? (
                      <div className={styles.unitCard}>
                        <div className={styles.cardActions}>
                          {/* group management removed: navigation to full editor handles group management now */}
                          <button 
                            className={styles.editBtn}
                            onClick={(e) => handleEditClick(unit, e)}
                            title="Upraviť"
                          >
                            ✎
                          </button>
                          <button 
                            className={styles.deleteBtn}
                            onClick={(e) => handleDeleteUnit(unit.scheduleUnitId, e)}
                            title="Odstrániť"
                          >
                            ✕
                          </button>
                        </div>
                        <div className={styles.subjectName}>{unit.subject.name}</div>
                        <div className={styles.typeBadge}>{unit.type}</div>
                        <div className={styles.teacherName}>{unit.teacher.name}</div>
                      </div>
                    ) : (
                      <div className={styles.addIcon}>+</div>
                    )}
                  </div>
                );
              })}
            </div>
          ))}
        </div>
      </div>

      {/* Modals */}
      <LoadingModal isOpen={showLoadingModal} message={loadingMessage} />
      
      <ConfirmModal
        isOpen={showConfirmModal}
        title={confirmModalData.title}
        message={confirmModalData.message}
        onConfirm={confirmModalData.onConfirm}
        onCancel={() => setShowConfirmModal(false)}
        type="danger"
      />
      
      <ErrorModal
        isOpen={showErrorModal}
        title={errorModalData.title}
        message={errorModalData.message}
        onClose={() => setShowErrorModal(false)}
        type={errorModalData.type}
      />

      {/* Student Group Manager removed — group editing handled in full editor */}
    </div>
  );
};

export default RoomScheduleModal;
