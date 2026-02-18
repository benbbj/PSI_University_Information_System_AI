import { useParams, useNavigate } from "react-router-dom";
import { useState, useEffect } from "react";
import styles from "./AddFinalTermBodz.module.css";
import { useAuth } from "../AuthContextx";
import ConfirmModal from "./ConfirmModal";
import ErrorModal from "./ErrorModal";
import LoadingModal from "./LoadingModal";

interface AddFinalTermBodyProps {
  lecturer: string;
}

interface Subject {
  subjectId: string;
  name: string;
  code: string;
}

interface Room {
  roomId: string;
  name: string;
}

export const AddFinalTermBody: React.FC<AddFinalTermBodyProps> = () => {
  const { subjectId } = useParams();
  const navigate = useNavigate();
  const { user } = useAuth();

  const [subject, setSubject] = useState<Subject | null>(null);
  const [rooms, setRooms] = useState<Room[]>([]);

  const [examDate, setExamDate] = useState("");
  const [timeSlot, setTimeSlot] = useState("");
  const [startTime, setStartTime] = useState("");
  const [endTime, setEndTime] = useState("");
  const [roomId, setRoomId] = useState("");
  const [capacity, setCapacity] = useState<number>(30);
  const [additionalInfo, setAdditionalInfo] = useState("");

  // Predefined time slots (1.5 hours with 10 min breaks)
  const timeSlots = [
    { label: "07:30 - 09:00", start: "07:30", end: "09:00" },
    { label: "09:10 - 10:40", start: "09:10", end: "10:40" },
    { label: "10:50 - 12:20", start: "10:50", end: "12:20" },
    { label: "12:30 - 14:00", start: "12:30", end: "14:00" },
    { label: "14:10 - 15:40", start: "14:10", end: "15:40" },
    { label: "15:50 - 17:20", start: "15:50", end: "17:20" },
    { label: "17:30 - 19:00", start: "17:30", end: "19:00" },
  ];

  // Modal states
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [modalMessage, setModalMessage] = useState("");
  const [modalType, setModalType] = useState<"error" | "warning" | "success">("success");
  const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null);

  useEffect(() => {
    fetchSubjectAndRooms();
  }, [subjectId]);

  // Update start/end times when time slot changes
  useEffect(() => {
    if (timeSlot) {
      const selected = timeSlots.find(slot => slot.label === timeSlot);
      if (selected) {
        setStartTime(selected.start);
        setEndTime(selected.end);
      }
    }
  }, [timeSlot]);

  const fetchSubjectAndRooms = async () => {
    try {
      setShowLoadingModal(true);
      const token = localStorage.getItem("token");

      if (!token) {
        setShowLoadingModal(false);
        setModalType("error");
        setModalMessage("Nie ste prihlásený. Prosím prihláste sa a skúste to znova.");
        setShowErrorModal(true);
        return;
      }

      // Fetch subject details
      const subjectResponse = await fetch(
        `http://localhost:8080/admin/subjects/${subjectId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!subjectResponse.ok) {
        setShowLoadingModal(false);
        if (subjectResponse.status === 403) {
          setModalType("error");
          setModalMessage("Nedostatočné oprávnenie na načítanie predmetu. Skontrolujte prihlásenie alebo oprávnenia.");
        } else {
          setModalType("error");
          setModalMessage("Nepodarilo sa načítať predmet. Skontrolujte, či je backend spustený.");
        }
        setShowErrorModal(true);
        return;
      }

      const subjectData = await subjectResponse.json();
      setSubject(subjectData);

      // Fetch available rooms
      const roomsResponse = await fetch("http://localhost:8080/admin/rooms", {
        headers: { Authorization: `Bearer ${token}` },
      });

      if (!roomsResponse.ok) {
        if (roomsResponse.status === 403) {
          setModalType("error");
          setModalMessage("Nedostatočné oprávnenie na načítanie miestností. Skontrolujte prihlásenie alebo oprávnenia.");
          setShowErrorModal(true);
        }
      } else {
        const roomsData = await roomsResponse.json();
        setRooms(roomsData);
      }

      setShowLoadingModal(false);
    } catch (error) {
      console.error("Error fetching data:", error);
      setModalType("error");
      setModalMessage("Chyba pri načítavaní údajov. Prosím skontrolujte pripojenie.");
      setShowErrorModal(true);
      setShowLoadingModal(false);
    }
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();

    if (!user?.teacherId) {
      setModalType("error");
      setModalMessage("Chyba: Nenašiel sa teacher ID");
      setShowErrorModal(true);
      return;
    }

    // Show confirmation modal
    setModalMessage(`Naozaj chcete vytvoriť termín skúšky pre ${subject?.name} dňa ${examDate} o ${startTime}?`);
    setConfirmAction(() => confirmSubmit);
    setShowConfirmModal(true);
  };

  const confirmSubmit = async () => {
    if (!user?.teacherId) {
      setModalType("error");
      setModalMessage("Chyba: Nenašiel sa teacher ID");
      setShowErrorModal(true);
      return;
    }

    try {
      setShowConfirmModal(false);
      setShowLoadingModal(true);

      const token = localStorage.getItem("token");

      const payload = {
        subjectId: subjectId,
        teacherId: user.teacherId,
        examDate: examDate,
        startTime: startTime,
        endTime: endTime,
        capacity: capacity,
        roomId: roomId || null,
        additionalInfo: additionalInfo || null,
      };

      console.log("Creating exam term:", payload);

      const response = await fetch(
        "http://localhost:8080/admin/final-exam-terms",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify(payload),
        }
      );

      setShowLoadingModal(false);

      if (response.ok) {
        const data = await response.json();
        console.log("✅ Created exam term:", data);
        setModalType("success");
        setModalMessage(`Termín skúšky bol úspešne vytvorený!\nDátum: ${examDate}\nČas: ${startTime} - ${endTime}`);
        setShowErrorModal(true);
        
        // Navigate after 2 seconds
        setTimeout(() => {
          navigate("/courses-and-schedule");
        }, 2000);
      } else {
        let errorMessage = "Neznáma chyba";
        try {
          const error = await response.json();
          errorMessage = error.error || error.message || "Neznáma chyba";
        } catch {
          errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        }
        
        console.error("Failed to create term:", errorMessage);
        setModalType("error");
        setModalMessage(`Chyba pri vytváraní termínu: ${errorMessage}`);
        setShowErrorModal(true);
      }
    } catch (error) {
      console.error("Error creating term:", error);
      setShowLoadingModal(false);
      setModalType("error");
      setModalMessage("Chyba pri vytváraní termínu. Skontrolujte pripojenie k serveru.");
      setShowErrorModal(true);
    }
  };

  if (!subject) {
    return (
      <div className={styles.container}>
        <h2>❌ Predmet sa nenašiel</h2>
        <button onClick={() => navigate("/courses-and-schedule")}>
          ← Späť na predmety
        </button>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <h2>➕ Pridať termín skúšky</h2>
      <h3>
        Predmet: {subject.name} ({subject.code})
      </h3>

      <form className={styles.form} onSubmit={handleSubmit}>
        <label>Dátum skúšky:</label>
        <input
          type="date"
          value={examDate}
          onChange={(e) => setExamDate(e.target.value)}
          required
        />

        <label>Čas skúšky (1.5 hodiny):</label>
        <select
          value={timeSlot}
          onChange={(e) => setTimeSlot(e.target.value)}
          required
        >
          <option value="">-- Vyber časový slot --</option>
          {timeSlots.map((slot) => (
            <option key={slot.label} value={slot.label}>
              {slot.label}
            </option>
          ))}
        </select>

        {startTime && endTime && (
          <div className={styles.timeInfo}>
            ⏰ Vybraný čas: {startTime} - {endTime}
          </div>
        )}

        <label>Miestnosť:</label>
        <select
          value={roomId}
          onChange={(e) => setRoomId(e.target.value)}
        >
          <option value="">-- Vyber miestnosť (nepovinné) --</option>
          {rooms.map((room) => (
            <option key={room.roomId} value={room.roomId}>
              {room.name}
            </option>
          ))}
        </select>

        <label>Kapacita (max. študentov):</label>
        <input
          type="number"
          min="1"
          value={capacity}
          onChange={(e) => setCapacity(parseInt(e.target.value))}
          required
        />

        <label>Dodatočné informácie (nepovinné):</label>
        <textarea
          value={additionalInfo}
          onChange={(e) => setAdditionalInfo(e.target.value)}
          placeholder="Napr. 'Prineste si notebooky' alebo 'Povolené písomné poznámky'"
          rows={3}
        />

        <div className={styles.buttonGroup}>
          <button type="submit" className={styles.submitButton}>
            💾 Vytvoriť termín
          </button>
          <button
            type="button"
            className={styles.cancelButton}
            onClick={() => navigate("/courses-and-schedule")}
          >
            Zrušiť
          </button>
        </div>
      </form>

      <LoadingModal isOpen={showLoadingModal} message="Načítavam..." />
      <ErrorModal 
        isOpen={showErrorModal} 
        message={modalMessage} 
        onClose={() => setShowErrorModal(false)} 
        type={modalType} 
      />
      <ConfirmModal 
        isOpen={showConfirmModal} 
        title="Potvrdenie"
        message={modalMessage} 
        onConfirm={confirmAction || (() => {})} 
        onCancel={() => setShowConfirmModal(false)} 
        type="warning"
      />
    </div>
  );
};
