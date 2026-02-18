import React, { useEffect, useState } from "react";
import styles from "./AdminProgramManagementBody.module.css";
import {
  GraduationCap,
  Edit,
  Trash2,
  PlusCircle,
  Users,
  Eye as EyeIcon,
} from "lucide-react";
import { useNavigate } from "react-router-dom";
import type { Course } from "../types/Subject";
import type { Student } from "../types/User";
import type { Teacher } from "../types/User";
import { ProgramDetailsModal } from "./ProgramDetailsModal";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";
import ErrorModal from "./ErrorModal";

// Extended Program view for management UI
interface ProgramManagementView {
  id: string;
  name: string;
  faculty: string; // faculty name as string
  leadingTeacher: Teacher | null;
  studyType: string;
  durationYears: number;
  info?: string;
  years: any[];
  students: Student[];
}

export const AdminProgramManagementBody: React.FC = () => {
  const [odbory, setOdbory] = useState<ProgramManagementView[]>([]);
  const [searchText, setSearchText] = useState("");
  const [searchField, setSearchField] = useState<"name" | "faculty" | "studyType" | "leadingTeacher" | "info">("name");
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [selectedProgram, setSelectedProgram] = useState<ProgramManagementView | null>(null);
  const navigate = useNavigate();

  const itemsPerPage = 2;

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

  // ✅ Helper: get token and prepare headers
  const getAuthHeaders = () => {
    const token = localStorage.getItem("token") || sessionStorage.getItem("token");
    return {
      Authorization: `Bearer ${token}`,
      "Content-Type": "application/json",
    };
  };

  // ✅ Fetch all programs + related data (subjects, students)
  useEffect(() => {
    const fetchData = async () => {
      try {
        setLoading(true);

        // 1️⃣ Get all programs
        const resPrograms = await fetch("http://localhost:8080/admin/programs", {
          headers: getAuthHeaders(),
        });
        if (!resPrograms.ok) throw new Error(`Failed to fetch programs (${resPrograms.status})`);
        const programs = await resPrograms.json();

        // 2️⃣ For each program, get subjects + students
        const odboryData: ProgramManagementView[] = await Promise.all(
          programs.map(async (program: any) => {
            const [resSubjects, resStudents] = await Promise.all([
              fetch(`http://localhost:8080/admin/programs/${program.programId}/subjects`, {
                headers: getAuthHeaders(),
              }),
              fetch(`http://localhost:8080/admin/users/students/program/${program.programId}`, {
                headers: getAuthHeaders(),
              }),
            ]);

            const subjects: Course[] = resSubjects.ok ? await resSubjects.json() : [];
            const students: Student[] = resStudents.ok ? await resStudents.json() : [];

            // Group subjects by year and semester
            const groupedYears: any[] = [];
            const byYear = subjects.reduce((acc: any, subj: Course) => {
              if (!acc[subj.year]) acc[subj.year] = [];
              acc[subj.year].push(subj);
              return acc;
            }, {});

            Object.keys(byYear).forEach((yearStr) => {
              const year = parseInt(yearStr);
              const semMap: any = byYear[year].reduce((acc: any, subj: Course) => {
                if (!acc[subj.semester]) acc[subj.semester] = [];
                acc[subj.semester].push(subj);
                return acc;
              }, {});

              const semesters = Object.keys(semMap).map((sem) => ({
                sem,
                courses: semMap[sem],
              }));

              groupedYears.push({ year, semesters });
            });

            return {
              id: program.programId,
              name: program.name,
              faculty: program.faculty?.name || "Neuvedená",
              leadingTeacher: program.leadingTeacher || null,
              studyType: program.studyType || "",
              durationYears: program.durationYears || 3,
              info: program.info || "",
              years: groupedYears,
              students,
            };
          })
        );

        setOdbory(odboryData);
      } catch (err: any) {
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, []);

  const filteredOdbory = odbory.filter((o) => {
    if (!searchText) return true;
    const q = searchText.trim().toLowerCase();
    switch (searchField) {
      case "name":
        return o.name.toLowerCase().includes(q);
      case "faculty":
        return o.faculty.toLowerCase().includes(q);
      case "studyType":
        return o.studyType.toLowerCase().includes(q);
      case "leadingTeacher":
        return (o.leadingTeacher?.name || "").toLowerCase().includes(q);
      case "info":
        return (o.info || "").toLowerCase().includes(q);
      default:
        return true;
    }
  });

  const totalPages = Math.ceil(filteredOdbory.length / itemsPerPage);
  const displayedOdbory = filteredOdbory.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  const handleCreateNew = () => navigate("/admin/programs/add");

  const handleDelete = (programId: string, programName: string) => {
    setConfirmModalData({
      title: "Odstrániť odbor",
      message: `Naozaj chcete odstrániť odbor "${programName}"? Táto akcia je nevratná.`,
      onConfirm: () => performDelete(programId),
    });
    setShowConfirmModal(true);
  };

  const performDelete = async (programId: string) => {
    setShowConfirmModal(false);
    
    try {
      setLoadingMessage("Odstraňujem odbor...");
      setShowLoadingModal(true);
      
      const res = await fetch(`http://localhost:8080/admin/programs/${programId}`, {
        method: "DELETE",
        headers: getAuthHeaders(),
      });

      setShowLoadingModal(false);

      if (!res.ok) {
        setErrorModalData({
          title: "Chyba",
          message: "Nepodarilo sa odstrániť odbor. Skúste to znova.",
          type: "error",
        });
        setShowErrorModal(true);
        return;
      }

      // Refresh list after deletion
      setOdbory((prev) => prev.filter((o) => o.id !== programId));
      
      setErrorModalData({
        title: "Úspech",
        message: "Odbor bol úspešne odstránený!",
        type: "success",
      });
      setShowErrorModal(true);
    } catch (err) {
      setShowLoadingModal(false);
      setErrorModalData({
        title: "Chyba pripojenia",
        message: "Nepodarilo sa pripojiť k serveru.",
        type: "error",
      });
      setShowErrorModal(true);
    }
  };

  if (loading) return <p>Načítavam dáta...</p>;
  if (error) return <p className={styles.error}>Chyba: {error}</p>;

  return (
    <div className={styles.container}>
      <div className={styles.topSection}>
        <div className={styles.headerLeft}>
          <h1 className={styles.heading}>Správa študijných odborov</h1>
          <p className={styles.subheading}>
            Zoznam študijných odborov, ich vedúci, predmety a zapísaní študenti.
          </p>
        </div>

        <div className={styles.controlsRow}>
          <div className={styles.searchGroup}>
            <select
              value={searchField}
              onChange={(e) => { setSearchField(e.target.value as any); setCurrentPage(1); }}
              className={styles.searchSelect}
            >
              <option value="name">Názov</option>
              <option value="faculty">Fakulta</option>
              <option value="studyType">Typ štúdia</option>
              <option value="leadingTeacher">Vedúci</option>
              <option value="info">Info</option>
            </select>
            <input
              className={styles.searchInput}
              placeholder={`Hľadať v ${searchField}...`}
              value={searchText}
              onChange={(e) => { setSearchText(e.target.value); setCurrentPage(1); }}
            />
            <button
              className={styles.primaryButton}
              onClick={() => setCurrentPage(1)}
            >
              Nájsť
            </button>
            <button
              className={styles.secondaryButton}
              onClick={() => { setSearchText(""); setSearchField("name"); setCurrentPage(1); }}
            >
              Reset
            </button>
          </div>

          <div className={styles.createWrapper}>
            <button className={styles.createBtn} onClick={handleCreateNew}>
              <PlusCircle /> Vytvoriť nový odbor
            </button>
          </div>
        </div>
      </div>

      <div className={styles.grid}>
        {displayedOdbory.map((o) => (
          <div key={o.id} className={styles.card}>
            <div className={styles.cardHeader}>
              <GraduationCap className={styles.icon} />
              <h2>{o.name}</h2>
            </div>
            
            <div className={styles.cardInfo}>
              <p className={styles.faculty}>
                <strong>Fakulta:</strong> {o.faculty}
              </p>
              <p>
                <strong>Vedúci:</strong> {o.leadingTeacher?.name || "Neuvedený"}
              </p>
              <p>
                <strong>Typ štúdia:</strong> {o.studyType}
              </p>
              <p>
                <strong>Trvanie:</strong> {o.durationYears} roky
              </p>
            </div>

            <div className={styles.stats}>
              <div className={styles.statItem}>
                <span className={styles.statValue}>{o.years.length}</span>
                <span className={styles.statLabel}>Ročníkov</span>
              </div>
              <div className={styles.statItem}>
                <span className={styles.statValue}>
                  {o.years.reduce((sum, y) => 
                    sum + y.semesters.reduce((s: number, sem: any) => s + sem.courses.length, 0), 0
                  )}
                </span>
                <span className={styles.statLabel}>Predmetov</span>
              </div>
              <div className={styles.statItem}>
                <Users size={16} />
                <span className={styles.statValue}>{o.students.length}</span>
                <span className={styles.statLabel}>Študentov</span>
              </div>
            </div>

            <div className={styles.actions}>
              <button
                className={styles.viewBtn}
                onClick={() => setSelectedProgram(o)}
              >
                <EyeIcon /> Zobraziť detail
              </button>
              <button
                className={styles.editBtn}
                onClick={() => navigate(`/admin/programs/edit/${o.id}`)}
              >
                <Edit /> Upraviť
              </button>
              <button 
                className={styles.deleteBtn}
                onClick={() => handleDelete(o.id, o.name)}
              >
                <Trash2 /> Odstrániť
              </button>
            </div>
          </div>
        ))}
      </div>

      <div className={styles.pagination}>
        {Array.from({ length: totalPages }, (_, i) => (
          <button
            key={i}
            className={i + 1 === currentPage ? styles.activePage : ""}
            onClick={() => setCurrentPage(i + 1)}
          >
            {i + 1}
          </button>
        ))}
      </div>

      {selectedProgram && (
        <ProgramDetailsModal
          program={selectedProgram}
          onClose={() => setSelectedProgram(null)}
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
