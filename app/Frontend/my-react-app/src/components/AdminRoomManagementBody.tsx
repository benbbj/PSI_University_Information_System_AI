import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./AdminRoomManagementBody.module.css";
import { Trash2, Pencil, CalendarDays } from "lucide-react";
import type { Room } from "../types/Faculty";
import RoomScheduleModal from "./RoomScheduleModal";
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

export const AdminRoomManagementBody: React.FC = () => {
  const navigate = useNavigate();
  const [rooms, setRooms] = useState<Room[]>([]);
  const [filter, setFilter] = useState("");
  const [selectedRoom, setSelectedRoom] = useState<Room | null>(null);
  const [page, setPage] = useState(1);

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

  // Fetch rooms from backend
  useEffect(() => {
    fetchRooms();
  }, []);

  const fetchRooms = async () => {
    try {
      const response = await fetch(`${API_BASE_URL}/rooms`, {
        headers: getAuthHeaders()
      });
      if (response.ok) {
        const data = await response.json();
        setRooms(data);
      } else {
        console.error("Failed to fetch rooms");
      }
    } catch (error) {
      console.error("Error fetching rooms:", error);
    }
  };

  const roomsPerPage = 8;
  const filteredRooms = rooms.filter((r) =>
    r.name.toLowerCase().includes(filter.toLowerCase())
  );
  const paginatedRooms = filteredRooms.slice(
    (page - 1) * roomsPerPage,
    page * roomsPerPage
  );

  const totalPages = Math.ceil(filteredRooms.length / roomsPerPage);

  const handleDeleteRoom = (roomId: string) => {
    setConfirmModalData({
      title: "Odstrániť miestnosť",
      message: "Naozaj chcete odstrániť túto miestnosť? Táto akcia je nevratná.",
      onConfirm: () => performDeleteRoom(roomId),
    });
    setShowConfirmModal(true);
  };

  const performDeleteRoom = async (roomId: string) => {
    setShowConfirmModal(false);
    
    try {
      setLoadingMessage("Odstraňujem miestnosť...");
      setShowLoadingModal(true);
      
      const response = await fetch(`${API_BASE_URL}/rooms/${roomId}`, {
        method: "DELETE",
        headers: getAuthHeaders()
      });

      setShowLoadingModal(false);

      if (response.ok) {
        setRooms(rooms.filter((r) => r.roomId !== roomId));
        setErrorModalData({
          title: "Úspech",
          message: "Miestnosť bola úspešne odstránená!",
          type: "success",
        });
        setShowErrorModal(true);
      } else {
        setErrorModalData({
          title: "Chyba",
          message: "Chyba pri odstraňovaní miestnosti. Skúste to znova.",
          type: "error",
        });
        setShowErrorModal(true);
      }
    } catch (error) {
      setShowLoadingModal(false);
      setErrorModalData({
        title: "Chyba pripojenia",
        message: "Nepodarilo sa pripojiť k serveru.",
        type: "error",
      });
      setShowErrorModal(true);
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.topSection}>
        <div>
          <h1 className={styles.heading}>Správa miestností</h1>
          <p className={styles.subheading}>
            Zoznam dostupných miestností a ich rozvrhové jednotky.
          </p>
        </div>

          <button
            className={styles.createBtn}
            onClick={() => navigate("/admin/rooms/new")}
                                                        >
            + Pridať miestnosť
        </button>
    </div>

      <div className={styles.filterSection}>
        <input
          type="text"
          placeholder="Filtrovať podľa názvu..."
          value={filter}
          onChange={(e) => setFilter(e.target.value)}
        />
      </div>

      {/* Rooms Table */}
      <div className={styles.tableWrapper}>
        <table className={styles.roomTable}>
          <thead>
            <tr>
              <th>Miestnosť</th>
              <th>Kapacita</th>
              <th>Status</th>
              <th>Akcie</th>
            </tr>
          </thead>
          <tbody>
            {paginatedRooms.map((room) => (
              <tr key={room.roomId}>
                <td>{room.name}</td>
                <td>{room.capacity}</td>
                <td>
                  <span className={room.isFree ? styles.free : styles.busy}>
                    {room.isFree ? "Voľná" : "Obsadená"}
                  </span>
                </td>
                <td className={styles.tableActions}>
                  <button
                    className={styles.viewBtn}
                    onClick={() => setSelectedRoom(room)}
                  >
                    <CalendarDays /> Rozvrh
                  </button>
                  <button
                    className={styles.editBtn}
                    onClick={() => navigate(`/admin/rooms/edit/${room.roomId}`)}
                  >
                    <Pencil /> Upraviť
                  </button>
                  <button
                    className={styles.deleteBtn}
                    onClick={() => handleDeleteRoom(room.roomId)}
                  >
                    <Trash2 /> Odstrániť
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      {/* Pagination */}
      {totalPages > 1 && (
        <div className={styles.pagination}>
          {Array.from({ length: totalPages }, (_, i) => (
            <button
              key={i}
              onClick={() => setPage(i + 1)}
              className={`${styles.pageBtn} ${page === i + 1 ? styles.activePage : ""}`}
            >
              {i + 1}
            </button>
          ))}
        </div>
      )}

      {/* Schedule Modal */}
      {selectedRoom && (
        <RoomScheduleModal 
          room={selectedRoom} 
          onClose={() => setSelectedRoom(null)} 
        />
      )}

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
    </div>
  );
};
