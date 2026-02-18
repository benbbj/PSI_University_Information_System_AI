import React, { useState, useEffect } from "react";
import { useNavigate, useParams } from "react-router-dom";
import styles from "./AdminRoomFormBody.module.css";
import {
  Save,
  XCircle,
  Building2,
  CheckCircle2,
} from "lucide-react";
import type { Faculty } from "../types/Faculty";
import LoadingModal from "./LoadingModal";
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

export const AdminRoomFormBody: React.FC = () => {
  const navigate = useNavigate();
  const { id } = useParams();

  const [roomName, setRoomName] = useState("");
  const [capacity, setCapacity] = useState<number>(0);
  const [isFree, setIsFree] = useState(true);
  const [facultyId, setFacultyId] = useState("");
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [periods, setPeriods] = useState<Array<any>>([]);
  const [selectedPeriodId, setSelectedPeriodId] = useState<string>("");

  // Modal states
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("Načítavam...");
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [errorModalData, setErrorModalData] = useState({
    title: "",
    message: "",
    type: "error" as "error" | "warning" | "success"
  });

  // Fetch faculties on mount
  useEffect(() => {
    fetchFaculties();
    if (id) {
      fetchRoomData(id);
    }
    fetchPeriods();
  }, [id]);

  const fetchFaculties = async () => {
    try {
      const response = await fetch(`http://localhost:8080/api/faculty`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setFaculties(data);
      }
    } catch (error) {
      console.error("Error fetching faculties:", error);
    }
  };

  const fetchRoomData = async (roomId: string) => {
    try {
      const response = await fetch(`${API_BASE_URL}/rooms/${roomId}`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setRoomName(data.name);
        setCapacity(data.capacity);
        setIsFree(data.isFree);
        setFacultyId(data.faculty?.facultyId || "");
      }
    } catch (error) {
      console.error("Error fetching room data:", error);
    }
  };

  const fetchPeriods = async () => {
    try {
      const resp = await fetch(`${API_BASE_URL}/periods`, { headers: getAuthHeaders() });
      if (resp.ok) {
        const data = await resp.json();
        setPeriods(data || []);
      }

      const activeResp = await fetch(`${API_BASE_URL}/periods/active`, { headers: getAuthHeaders() });
      if (activeResp.ok) {
        const active = await activeResp.json();
        if (active && active.periodId) {
          setSelectedPeriodId(active.periodId);
        }
      }
    } catch (error) {
      console.error("Error fetching periods:", error);
    }
  };

  const handleSave = async (openSchedule = false) => {
    if (!roomName.trim() || capacity <= 0 || !facultyId) {
      setErrorModalData({
        title: "Neplatné údaje",
        message: "Vyplňte všetky polia správne!",
        type: "warning"
      });
      setShowErrorModal(true);
      return;
    }

    const roomData = {
      name: roomName,
      capacity,
      isFree,
      facultyId
    };

    setLoadingMessage(id ? "Aktualizujem miestnosť..." : "Ukladám miestnosť...");
    setShowLoadingModal(true);

    try {
      const url = id ? `${API_BASE_URL}/rooms/${id}` : `${API_BASE_URL}/rooms`;
      const method = id ? "PUT" : "POST";
      
      const response = await fetch(url, {
        method,
        headers: getAuthHeaders(),
        body: JSON.stringify(roomData)
      });

      setShowLoadingModal(false);

      if (response.ok) {
        const saved = await response.json();
        setErrorModalData({
          title: "Úspech",
          message: `Miestnosť "${roomName}" bola úspešne ${id ? "aktualizovaná" : "pridaná"}!`,
          type: "success"
        });
        setShowErrorModal(true);
        setTimeout(() => {
          if (openSchedule) {
            const roomId = id || saved?.roomId || saved?.id;
            if (roomId) {
              navigate(`/admin/rooms/${roomId}/schedule?periodId=${selectedPeriodId}`);
              return;
            }
          }
          navigate("/admin/rooms");
        }, 700);
      } else {
        setErrorModalData({
          title: "Chyba",
          message: "Chyba pri ukladaní miestnosti",
          type: "error"
        });
        setShowErrorModal(true);
      }
    } catch (error) {
      console.error("Error saving room:", error);
      setShowLoadingModal(false);
      setErrorModalData({
        title: "Chyba",
        message: "Chyba pri ukladaní miestnosti",
        type: "error"
      });
      setShowErrorModal(true);
    }
  };

  const handleSaveAndOpenSchedule = async () => {
    await handleSave(true);
  };

  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>
        <Building2 className={styles.icon} />{" "}
        {id ? "Upraviť miestnosť" : "Pridať novú miestnosť"}
      </h1>
      <p className={styles.subheading}>
        Vyplňte údaje o miestnosti a spravujte jej rozvrh.
      </p>

      <div className={styles.form}>
        <label>Názov miestnosti</label>
        <input
          type="text"
          value={roomName}
          onChange={(e) => setRoomName(e.target.value)}
          placeholder="Napr. PC Lab A1"
        />

        <label>Kapacita</label>
        <input
          type="number"
          min={1}
          value={capacity || ""}
          onChange={(e) => setCapacity(parseInt(e.target.value) || 0)}
          placeholder="Zadajte počet miest"
        />

        <label>Fakulta</label>
        <select
          value={facultyId}
          onChange={(e) => setFacultyId(e.target.value)}
          required
        >
          <option value="">-- Vyberte fakultu --</option>
          {faculties.map((f) => (
            <option key={f.facultyId} value={f.facultyId}>
              {f.name}
            </option>
          ))}
        </select>

        <label>Obdobie</label>
        <select
          value={selectedPeriodId}
          onChange={(e) => setSelectedPeriodId(e.target.value)}
        >
          <option value="">-- Vybrať obdobie (alebo aktuálne) --</option>
          {periods.map((p) => (
            <option key={p.periodId} value={p.periodId}>
              {p.name || `${p.academicYear} • ${p.semester}`}
            </option>
          ))}
        </select>

        <label>Stav miestnosti</label>
        <div className={styles.radioGroup}>
          <label className={styles.radioOption}>
            <input
              type="radio"
              checked={isFree}
              onChange={() => setIsFree(true)}
            />
            <CheckCircle2 className={`${styles.statusIcon} ${styles.free}`} />
            Voľná
          </label>

          <label className={styles.radioOption}>
            <input
              type="radio"
              checked={!isFree}
              onChange={() => setIsFree(false)}
            />
            <XCircle className={`${styles.statusIcon} ${styles.busy}`} />
            Obsadená
          </label>
        </div>

        {/* ---- Form Buttons ---- */}
        <div className={styles.actions}>
          <button onClick={() => handleSave(false)} className={styles.saveBtn}>
            <Save /> {id ? "Uložiť zmeny" : "Uložiť miestnosť"}
          </button>
          <button onClick={handleSaveAndOpenSchedule} className={styles.saveBtn} style={{background: '#0ea5e9'}}>
            <Save /> Uložiť a otvoriť rozvrh
          </button>
          <button
            onClick={() => navigate("/admin/rooms")}
            className={styles.cancelBtn}
          >
            <XCircle /> Zrušiť
          </button>
        </div>
      </div>

      {/* Modals */}
      <LoadingModal isOpen={showLoadingModal} message={loadingMessage} />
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
