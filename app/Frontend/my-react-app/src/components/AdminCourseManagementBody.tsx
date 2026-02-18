import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./AdminCourseManagementBody.module.css";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";
import ErrorModal from "./ErrorModal";

interface Faculty {
  facultyId: string;
  name: string;
}

interface Program {
  programId: string;
  name: string;
}

interface Subject {
  subjectId: string;
  name: string;
  credits: number;
  year: number;
  semester: string;
  faculty: Faculty;
  program: Program;
}

export const AdminCourseManagementBody: React.FC = () => {
  const navigate = useNavigate();
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [filter, setFilter] = useState({
    faculty: "",
    program: "",
    year: "",
    semester: "",
  });
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [programs, setPrograms] = useState<Program[]>([]);
  const [searchField, setSearchField] = useState<"name" | "code">("name");
  const [searchValue, setSearchValue] = useState("");
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 20;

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

  // === Fetch subjects ===
  useEffect(() => {
    const fetchSubjects = async () => {
      try {
        const token = localStorage.getItem("token");
        const res = await fetch("http://localhost:8080/admin/subjects", {
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
        });

        if (!res.ok) {
          console.error(`⚠️ ${res.status} on GET /admin/subjects`);
          return;
        }

        const data = await res.json();
        setSubjects(data);
      } catch (err) {
        console.error("❌ Failed to fetch subjects:", err);
      }
    };

    fetchSubjects();
  }, []);

  // Fetch faculties & programs for filter selects
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const token = localStorage.getItem("token");
        const [facRes, progRes] = await Promise.all([
          fetch("http://localhost:8080/api/faculty", { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } }),
          fetch("http://localhost:8080/admin/programs", { headers: { "Content-Type": "application/json", Authorization: `Bearer ${token}` } }),
        ]);

        if (facRes.ok) setFaculties(await facRes.json());
        if (progRes.ok) setPrograms(await progRes.json());
      } catch (e) {
        console.error("Error loading faculties/programs:", e);
      }
    };

    loadOptions();
  }, []);

  // === Filtering ===
  const filteredSubjects = subjects.filter((s) => {
    // search
    if (searchValue) {
      const v = searchValue.toLowerCase();
      if (searchField === "name" && !(s.name || "").toLowerCase().includes(v)) return false;
      if (searchField === "code" && !(s.subjectId || "").toLowerCase().includes(v)) return false;
    }

    // faculty/program/year/semester filters
    if (filter.faculty && s.faculty?.facultyId !== filter.faculty) return false;
    if (filter.program && s.program?.programId !== filter.program) return false;
    if (filter.year && s.year.toString() !== filter.year) return false;
    if (filter.semester && s.semester !== filter.semester) return false;

    return true;
  });

  const totalPages = Math.ceil(filteredSubjects.length / itemsPerPage);
  const displayedSubjects = filteredSubjects.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // === Delete subject ===
  const handleDelete = (id: string) => {
    setConfirmModalData({
      title: "Odstrániť predmet",
      message: "Naozaj chcete odstrániť tento predmet? Táto akcia je nevratná.",
      onConfirm: () => performDelete(id),
    });
    setShowConfirmModal(true);
  };

  const applyFilters = () => {
    // Filters are reactive, but reset to first page when apply is clicked
    setCurrentPage(1);
  };

  const resetFilters = () => {
    setSearchValue("");
    setSearchField("name");
    setFilter({ faculty: "", program: "", year: "", semester: "" });
    setCurrentPage(1);
  };

  const performDelete = async (id: string) => {
    setShowConfirmModal(false);
    
    try {
      setLoadingMessage("Odstraňujem predmet...");
      setShowLoadingModal(true);
      
      const token = localStorage.getItem("token");
      const res = await fetch(`http://localhost:8080/admin/subjects/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setShowLoadingModal(false);

      if (res.ok) {
        setSubjects(subjects.filter((s) => s.subjectId !== id));
        setErrorModalData({
          title: "Úspech",
          message: "Predmet bol úspešne odstránený!",
          type: "success",
        });
        setShowErrorModal(true);
      } else {
        setErrorModalData({
          title: "Chyba",
          message: "Nepodarilo sa odstrániť predmet. Skúste to znova.",
          type: "error",
        });
        setShowErrorModal(true);
      }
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

  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>Správa predmetov</h1>

      {/* === Filters === */}
      <div className={styles.filters}>
        <div className={styles.filterRow}>
          <div className={styles.actionsRow}>
            <button className={`${styles.primaryButton} ${styles.small}`} onClick={applyFilters}>Použiť filtre</button>
            <button className={`${styles.secondaryButton} ${styles.small}`} onClick={resetFilters}>Reset</button>

            <div className={styles.searchGroup}>
              <select
                className={styles.searchSelect}
                value={searchField}
                onChange={(e) => setSearchField(e.target.value as any)}
              >
                <option value="name">Názov</option>
                <option value="code">Kód</option>
              </select>
              <input
                className={styles.searchInput}
                type="text"
                placeholder={searchField === "name" ? "Hľadať podľa názvu" : "Hľadať podľa kódu"}
                value={searchValue}
                onChange={(e) => setSearchValue(e.target.value)}
              />
            </div>
          </div>

          <select
            className={styles.filterSelect}
            value={filter.faculty}
            onChange={(e) => setFilter({ ...filter, faculty: e.target.value })}
          >
            <option value="">Všetky fakulty</option>
            {faculties.map((f) => (
              <option key={f.facultyId} value={f.facultyId}>
                {f.name}
              </option>
            ))}
          </select>

          <select
            className={styles.filterSelect}
            value={filter.program}
            onChange={(e) => setFilter({ ...filter, program: e.target.value })}
          >
            <option value="">Všetky programy</option>
            {programs.map((p) => (
              <option key={p.programId} value={p.programId}>
                {p.name}
              </option>
            ))}
          </select>

          <select
            value={filter.year}
            onChange={(e) => setFilter({ ...filter, year: e.target.value })}
          >
            <option value="">Rok</option>
            {[1, 2, 3, 4].map((y) => (
              <option key={y} value={y}>
                {y}
              </option>
            ))}
          </select>

          <select
            value={filter.semester}
            onChange={(e) => setFilter({ ...filter, semester: e.target.value })}
          >
            <option value="">Semester</option>
            <option value="Zimný">Zimný</option>
            <option value="Letný">Letný</option>
          </select>
        </div>

        <div className={styles.tableToolbar}>
          <div className={styles.tableTitle}>Zoznam predmetov</div>
          <button className={`${styles.addButton} ${styles.small}`} onClick={() => navigate("/admin/courses/add")}>+ Pridať predmet</button>
        </div>
      </div>

      {/* === Table === */}
      <table className={styles.table}>
        <thead>
          <tr>
            <th>Názov predmetu</th>
            <th>Kredity</th>
            <th>Fakulta</th>
            <th>Program</th>
            <th>Rok</th>
            <th>Semester</th>
            <th>Akcie</th>
          </tr>
        </thead>
        <tbody>
          {displayedSubjects.map((s) => (
            <tr key={s.subjectId}>
              <td>{s.name}</td>
              <td>{s.credits}</td>
              <td>{s.faculty?.name}</td>
              <td>{s.program?.name}</td>
              <td>{s.year}</td>
              <td>{s.semester}</td>
              <td>
                <button
                  className={styles.editButton}
                  onClick={() => navigate(`/admin/courses/edit/${s.subjectId}`)}
                >
                  Upraviť
                </button>
                <button
                  className={styles.deleteButton}
                  onClick={() => handleDelete(s.subjectId)}
                >
                  Odstrániť
                </button>
              </td>
            </tr>
          ))}
        </tbody>
      </table>

      {/* === Pagination === */}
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
