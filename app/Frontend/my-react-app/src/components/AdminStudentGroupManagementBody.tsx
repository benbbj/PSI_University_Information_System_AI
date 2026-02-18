import React, { useState, useEffect } from "react";
import styles from "./AdminStudentGroupManagementBody.module.css";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";
import ErrorModal from "./ErrorModal";
import { StudentGroupStudentsModal } from "./StudentGroupStudentsModal";

interface Program {
  programId: string;
  name: string;
  facultyId: string;
}

interface StudentGroup {
  groupId: string;
  name: string;
  yearOfStudy: number;
  maxCapacity: number;
  currentCount: number;
}

export const AdminStudentGroupManagementBody: React.FC = () => {
  const [programs, setPrograms] = useState<Program[]>([]);
  const [groups, setGroups] = useState<StudentGroup[]>([]);
  
  const [selectedProgram, setSelectedProgram] = useState<string>("");
  const [selectedYear, setSelectedYear] = useState<number>(1);
  const [groupSize, setGroupSize] = useState<number>(20);
  
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string>("");
  const [successMessage, setSuccessMessage] = useState<string>("");
  
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean;
    title: string;
    message: string;
    onConfirm: () => void;
  }>({
    isOpen: false,
    title: "",
    message: "",
    onConfirm: () => {},
  });

  const [viewStudentsModal, setViewStudentsModal] = useState<{
    isOpen: boolean;
    groupId: string;
    groupName: string;
  }>({
    isOpen: false,
    groupId: "",
    groupName: "",
  });

  // Load programs on mount
  useEffect(() => {
    fetchPrograms();
  }, []);

  // Load groups when program is selected
  useEffect(() => {
    if (selectedProgram) {
      fetchGroups(selectedProgram);
    }
  }, [selectedProgram]);

  const fetchPrograms = async () => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:8080/admin/programs", {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setPrograms(data);
      }
    } catch (err) {
      console.error("Failed to fetch programs:", err);
    }
  };

  const fetchGroups = async (programId: string) => {
    try {
      const token = localStorage.getItem("token");
      const res = await fetch(`http://localhost:8080/admin/student-groups/program/${programId}`, {
        headers: { Authorization: `Bearer ${token}` },
      });
      if (res.ok) {
        const data = await res.json();
        setGroups(data);
      }
    } catch (err) {
      console.error("Failed to fetch groups:", err);
    }
  };

  const handleAutoCreateGroups = async () => {
    if (!selectedProgram) {
      setError("Prosím vyberte program");
      return;
    }

    setLoading(true);
    setError("");

    try {
      const token = localStorage.getItem("token");
      const res = await fetch("http://localhost:8080/admin/student-groups/auto-create", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          programId: selectedProgram,
          yearOfStudy: selectedYear,
          groupSize,
        }),
      });

      if (res.ok) {
        const result = await res.json();
        setSuccessMessage(
          `✅ ${result.message}\nVytvorené skupiny: ${result.groupsCreated}\nDistribuovaní študenti: ${result.studentsDistributed}`
        );
        // Refresh groups
        fetchGroups(selectedProgram);
      } else {
        const err = await res.json();
        console.error("Backend error:", err);
        setError(err.error || err.details || "Nepodarilo sa vytvoriť skupiny");
      }
    } catch (err: any) {
      console.error("Network error:", err);
      setError(err.message || "Chyba siete");
    } finally {
      setLoading(false);
    }
  };

  const handleDeleteGroup = (groupId: string, groupName: string) => {
    setConfirmModal({
      isOpen: true,
      title: "Zmazať skupinu",
      message: `Naozaj chcete zmazať skupinu "${groupName}"? Táto akcia je nenávratná.`,
      onConfirm: async () => {
        setConfirmModal({ ...confirmModal, isOpen: false });
        setLoading(true);
        try {
          const token = localStorage.getItem("token");
          const res = await fetch(`http://localhost:8080/admin/student-groups/${groupId}`, {
            method: "DELETE",
            headers: { Authorization: `Bearer ${token}` },
          });

          if (res.ok) {
            setSuccessMessage("✅ Skupina bola úspešne zmazaná");
            fetchGroups(selectedProgram);
          } else {
            const errData = await res.json();
            setError(errData.error || errData.details || "Nepodarilo sa zmazať skupinu");
          }
        } catch (err: any) {
          console.error("Network error:", err);
          setError(err.message || "Chyba siete");
        } finally {
          setLoading(false);
        }
      },
    });
  };

  const handleViewStudents = (groupId: string, groupName: string) => {
    console.log("Opening student view modal for group:", groupId, groupName);
    setViewStudentsModal({
      isOpen: true,
      groupId,
      groupName,
    });
  };

  return (
    <div className={styles.container}>
      <h1>Správa študentských skupín</h1>
      <p>Distribuovať študentov do skupín pre rozvrh</p>

      <div className={styles.section}>
        <h2>1. Vyber program</h2>
        
        <div className={styles.row}>
          <div>
            <label>Program</label>
            <select value={selectedProgram} onChange={(e) => setSelectedProgram(e.target.value)}>
              <option value="">-- Vyber program --</option>
              {programs.map((p) => (
                <option key={p.programId} value={p.programId}>
                  {p.name}
                </option>
              ))}
            </select>
          </div>
        </div>
        <p style={{ color: "#7f8c8d", fontSize: "0.9rem", marginTop: "0.5rem" }}>
          Skupiny sú viazané na program, nie na konkrétny predmet. Študenti v skupine navštevujú rozvrh spolu pre všetky predmety.
        </p>
      </div>

      <div className={styles.section}>
        <h2>2. Vytvor skupiny automaticky</h2>
        
        <div className={styles.row}>
          <div>
            <label>Ročník</label>
            <input
              type="number"
              min="1"
              max="5"
              value={selectedYear}
              onChange={(e) => setSelectedYear(Number(e.target.value))}
            />
          </div>

          <div>
            <label>Veľkosť skupiny</label>
            <input
              type="number"
              min="5"
              max="50"
              value={groupSize}
              onChange={(e) => setGroupSize(Number(e.target.value))}
            />
          </div>
        </div>

        <button
          className={styles.createButton}
          onClick={handleAutoCreateGroups}
          disabled={loading || !selectedProgram}
        >
          {loading ? "Vytváranie..." : "🎓 Vytvoriť skupiny a distribuovať študentov"}
        </button>

        {error && <div className={styles.error}>{error}</div>}
      </div>

      {groups.length > 0 && (
        <div className={styles.section}>
          <h2>3. Existujúce skupiny</h2>
          
          <table className={styles.table}>
            <thead>
              <tr>
                <th>Názov skupiny</th>
                <th>Ročník</th>
                <th>Študenti</th>
                <th>Kapacita</th>
                <th>Akcie</th>
              </tr>
            </thead>
            <tbody>
              {groups.map((group) => (
                <tr key={group.groupId}>
                  <td>{group.name}</td>
                  <td>{group.yearOfStudy}</td>
                  <td>{group.currentCount}</td>
                  <td>{group.maxCapacity}</td>
                  <td>
                    <button type="button" onClick={() => handleViewStudents(group.groupId, group.name)}>👥 Zobraziť</button>
                    <button type="button" onClick={() => handleDeleteGroup(group.groupId, group.name)}>🗑️ Zmazať</button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Modals */}
      <LoadingModal isOpen={loading} message="Spracovávam..." />
      
      <ConfirmModal
        isOpen={confirmModal.isOpen}
        title={confirmModal.title}
        message={confirmModal.message}
        onConfirm={confirmModal.onConfirm}
        onCancel={() => setConfirmModal({ ...confirmModal, isOpen: false })}
        type="danger"
      />
      
      <ErrorModal
        isOpen={!!error}
        title="Chyba"
        message={error}
        onClose={() => setError("")}
      />

      <ErrorModal
        isOpen={!!successMessage}
        title="Úspech"
        message={successMessage}
        onClose={() => setSuccessMessage("")}
        type="success"
      />

      <StudentGroupStudentsModal
        isOpen={viewStudentsModal.isOpen}
        groupId={viewStudentsModal.groupId}
        groupName={viewStudentsModal.groupName}
        onClose={() => setViewStudentsModal({ isOpen: false, groupId: "", groupName: "" })}
        onUpdate={() => fetchGroups(selectedProgram)}
      />
    </div>
  );
};
