import React, { useState, useEffect } from "react";
import styles from "./ThesisBody.module.css";
import { ThesisMineTab } from "./ThesisMineTab";
import { ThesisAddTab } from "./ThesisAddTab";
import { ThesisAllTab } from "./ThesisAllTab";
import { useAuth } from "../AuthContextx";
import type { Thesis } from "../types/Thesis";
import ErrorModal from "./ErrorModal";
import LoadingModal from "./LoadingModal";

export interface Student {
  studentId: string;
  name: string;
  program: string;
  year: number;
}

export const ThesisBody: React.FC = () => {
  const { user } = useAuth();
  const [activeTab, setActiveTab] = useState<"all" | "mine" | "add">("all");
  const [filterText, setFilterText] = useState("");
  const [filterStatus, setFilterStatus] = useState<"All" | "Available" | "Assigned" | "Completed">("All");
  const [filterType, setFilterType] = useState<"All" | "Bakalárska práca" | "Diplomová práca">("All");
  
  const [students, setStudents] = useState<Student[]>([]);
  const [theses, setTheses] = useState<Thesis[]>([]);
  const [myTheses, setMyTheses] = useState<Thesis[]>([]);
  
  // Modal states
  const [isLoading, setIsLoading] = useState(false);
  const [loadingMessage, setLoadingMessage] = useState("");
  const [error, setError] = useState<{ message: string; title?: string } | null>(null);

  // Fetch all theses and students on component mount
  useEffect(() => {
    fetchTheses();
    fetchStudents();
  }, []);

  // Fetch teacher's theses when user or tab changes
  useEffect(() => {
    if (user?.teacherId && activeTab === "mine") {
      fetchMyTheses();
    }
  }, [user, activeTab]);

  const fetchTheses = async () => {
    try {
      setIsLoading(true);
      setLoadingMessage("Načítavam témy...");
      
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:8080/admin/thesis", {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (!response.ok) throw new Error("Nepodarilo sa načítať témy");
      
      const data = await response.json();
      setTheses(data.map(mapBackendToFrontend));
    } catch (error) {
      console.error("Error fetching theses:", error);
      setError({
        title: "Chyba pri načítavaní",
        message: error instanceof Error ? error.message : "Nepodarilo sa načítať témy",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchMyTheses = async () => {
    try {
      setIsLoading(true);
      setLoadingMessage("Načítavam vaše témy...");
      
      const token = localStorage.getItem("token");
      const response = await fetch(
        `http://localhost:8080/admin/thesis/supervisor/${user?.teacherId}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );
      
      if (!response.ok) throw new Error("Nepodarilo sa načítať vaše témy");
      
      const data = await response.json();
      setMyTheses(data.map(mapBackendToFrontend));
    } catch (error) {
      console.error("Error fetching my theses:", error);
      setError({
        title: "Chyba pri načítavaní",
        message: error instanceof Error ? error.message : "Nepodarilo sa načítať vaše témy",
      });
    } finally {
      setIsLoading(false);
    }
  };

  const fetchStudents = async () => {
    try {
      setIsLoading(true);
      setLoadingMessage("Načítavam študentov...");
      
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:8080/admin/students", {
        headers: { Authorization: `Bearer ${token}` },
      });
      
      if (!response.ok) throw new Error("Nepodarilo sa načítať študentov");
      
      const data = await response.json();
      setStudents(data.map((s: any) => ({
        studentId: s.studentId,
        name: s.name,
        program: s.program?.name || "N/A",
        year: s.yearOfStudy || 1,
      })));
    } catch (error) {
      console.error("Error fetching students:", error);
      setError({
        title: "Chyba pri načítavaní",
        message: error instanceof Error ? error.message : "Nepodarilo sa načítať študentov",
      });
    } finally {
      setIsLoading(false);
    }
  };

  // Map backend DTO to frontend Thesis type
  const mapBackendToFrontend = (backendThesis: any): Thesis => {
    return {
      id: backendThesis.thesisId,
      title: backendThesis.title,
      subtitle: backendThesis.subtitle,
      type: backendThesis.type,
      description: backendThesis.description,
      instructions: backendThesis.instructions,
      supervisor: backendThesis.supervisorName || "",
      supervisorId: backendThesis.supervisorId,
      consultant: backendThesis.consultantName,
      consultantId: backendThesis.consultantId,
      opponent: backendThesis.opponentName,
      opponentId: backendThesis.opponentId,
      primaryLang: backendThesis.primaryLang,
      secondaryLang: backendThesis.secondaryLang,
      department: backendThesis.department,
      createdDate: backendThesis.createdAt?.split("T")[0],
      assignedDate: backendThesis.assignedAt?.split("T")[0],
      deadline: backendThesis.deadline,
      status: backendThesis.status,
      assignedStudent: backendThesis.students?.[0]?.studentName,
      students: backendThesis.students || [],
      keywords: backendThesis.keywords,
      abstract: backendThesis.abstract,
      additionalInfo: backendThesis.additionalInfo,
      facultyId: backendThesis.facultyId,
      facultyName: backendThesis.facultyName,
      programId: backendThesis.programId,
      programName: backendThesis.programName,
    };
  };

  const filteredTheses = theses.filter((t) => {
    const matchesText =
      t.title.toLowerCase().includes(filterText.toLowerCase()) ||
      t.description.toLowerCase().includes(filterText.toLowerCase());
    const matchesStatus = filterStatus === "All" || t.status === filterStatus;
    const matchesType = filterType === "All" || t.type === filterType;
    return matchesText && matchesStatus && matchesType;
  });

  return (
    <div className={styles.container}>
      <h2 className={styles.mainHeading}>🎓 Správa záverečných prác</h2>

      {/* Tabs */}
      <div className={styles.tabs}>
        {["all", "mine", "add"].map((tab) => (
          <button
            key={tab}
            className={`${styles.tabButton} ${activeTab === tab ? styles.active : ""}`}
            onClick={() => setActiveTab(tab as any)}
          >
            {tab === "all" && "📚 Všetky témy"}
            {tab === "mine" && "👨‍🏫 Moje témy"}
            {tab === "add" && "➕ Pridať novú tému"}
          </button>
        ))}
      </div>

      {/* Filter */}
      {activeTab !== "add" && (
        <div className={styles.filterBar}>
          <input
            type="text"
            placeholder="🔍 Vyhľadať tému podľa názvu alebo popisu..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
          />
          <select value={filterStatus} onChange={(e) => setFilterStatus(e.target.value as any)}>
            <option value="All">Všetky stavy</option>
            <option value="Available">Dostupné</option>
            <option value="Assigned">Pridelené</option>
            <option value="Completed">Dokončené</option>
          </select>
          <select value={filterType} onChange={(e) => setFilterType(e.target.value as any)}>
            <option value="All">Všetky druhy</option>
            <option value="Bakalárska práca">Bakalárska práca</option>
            <option value="Diplomová práca">Diplomová práca</option>
          </select>
        </div>
      )}

      {activeTab === "all" && <ThesisAllTab theses={filteredTheses} />}
      {activeTab === "mine" && (
        <ThesisMineTab 
          theses={myTheses} 
          setTheses={setMyTheses} 
          students={students} 
          onUpdate={fetchMyTheses}
        />
      )}
      {activeTab === "add" && (
        <ThesisAddTab 
          setTheses={(updater) => {
            setTheses(updater);
            if (user?.teacherId) {
              fetchMyTheses(); // Also update "My Theses" when a new thesis is added
            }
          }} 
        />
      )}
      
      {/* Modals */}
      <LoadingModal isOpen={isLoading} message={loadingMessage} />
      <ErrorModal
        isOpen={error !== null}
        title={error?.title}
        message={error?.message || ""}
        onClose={() => setError(null)}
      />
    </div>
  );
};
