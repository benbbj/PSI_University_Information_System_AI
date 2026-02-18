import React, { useState, useEffect } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./AdminUserManagementBody.module.css";
import type { Student, Teacher } from "../types/User";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";
import ErrorModal from "./ErrorModal";

export const AdminUserManagementBody: React.FC = () => {
  const [tab, setTab] = useState<"students" | "teachers">("students");
  const [students, setStudents] = useState<Student[]>([]);
  const [teachers, setTeachers] = useState<Teacher[]>([]);
  const [studentFilter, setStudentFilter] = useState({
    faculty: "",
    programId: "",
    name: "",
    email: "",
    field: "",
    studyType: "",
  });
  // Draft filters before applying
  const [studentFilterDraft, setStudentFilterDraft] = useState({ ...studentFilter });
  const [searchField, setSearchField] = useState<"name" | "studyNumber" | "email">("name");
  const [searchValue, setSearchValue] = useState("");
  const [teacherFilter, setTeacherFilter] = useState({ faculty: "" });
  const [teacherFilterDraft, setTeacherFilterDraft] = useState({ faculty: "", name: "", email: "" });
  const [teacherSearchField, setTeacherSearchField] = useState<"name" | "email">("name");
  const [teacherSearchValue, setTeacherSearchValue] = useState("");
  const [faculties, setFaculties] = useState<{ facultyId: string; name: string }[]>([]);
  const [programs, setPrograms] = useState<{ programId: string; name: string }[]>([]);
  const [currentPage, setCurrentPage] = useState(1);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState("");

  const navigate = useNavigate();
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

  // ===========================
  // Fetch Students & Teachers
  // ===========================
  useEffect(() => {
    const fetchData = async () => {
      setLoading(true);
      setError("");

      try {
        const token = localStorage.getItem("token");
        if (!token) throw new Error("Token not found — please log in again.");

        const endpoint =
          tab === "students"
            ? "http://localhost:8080/admin/users/students"
            : "http://localhost:8080/admin/users/teachers";

        const res = await fetch(endpoint, {
          method: "GET",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`, // ✅ send token
          },
        });

        if (!res.ok)
          throw new Error(
            tab === "students"
              ? "Nepodarilo sa načítať študentov"
              : "Nepodarilo sa načítať učiteľov"
          );

        const data = await res.json();
        console.log("📦 Student data received from backend:", data);
        if (tab === "students") setStudents(data);
        else setTeachers(data);
      } catch (err: any) {
        console.error(err);
        setError(err.message);
      } finally {
        setLoading(false);
      }
    };

    fetchData();
  }, [tab]);

  // Fetch faculties & programs once on mount so filter selects show only existing options
  useEffect(() => {
    const loadOptions = async () => {
      try {
        const token = localStorage.getItem("token");
        const headers: any = { "Content-Type": "application/json" };
        if (token) headers.Authorization = `Bearer ${token}`;

        const [facRes, progRes] = await Promise.all([
          fetch("http://localhost:8080/api/faculty", { headers }),
          fetch("http://localhost:8080/admin/programs", { headers }),
        ]);

        if (facRes.ok) setFaculties(await facRes.json());
        else console.warn("Failed to load faculties for filters");

        if (progRes.ok) setPrograms(await progRes.json());
        else console.warn("Failed to load programs for filters");
      } catch (e) {
        console.error("Error loading filter options", e);
      }
    };

    loadOptions();
  }, []);

  // ===========================
  // Delete user
  // ===========================
  const handleDelete = (type: "student" | "teacher", id: string, name: string) => {
    setConfirmModalData({
      title: "Odstrániť používateľa",
      message: `Naozaj chcete odstrániť používateľa ${name}? Táto akcia je nevratná.`,
      onConfirm: () => performDelete(type, id),
    });
    setShowConfirmModal(true);
  };

  const performDelete = async (type: "student" | "teacher", id: string) => {
    setShowConfirmModal(false);

    try {
      const token = localStorage.getItem("token");
      if (!token) throw new Error("Token not found — please log in again.");

      setLoadingMessage("Odstraňujem používateľa...");
      setShowLoadingModal(true);

      const res = await fetch(`http://localhost:8080/admin/users/${type}/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setShowLoadingModal(false);

      if (!res.ok) throw new Error("Odstránenie zlyhalo");

      setErrorModalData({
        title: "Úspech",
        message: `${type === "student" ? "Študent" : "Učiteľ"} bol úspešne odstránený.`,
        type: "success",
      });
      setShowErrorModal(true);

      // refresh list
      if (type === "student")
        setStudents((prev) => prev.filter((s) => s.studentId !== id));
      else setTeachers((prev) => prev.filter((t) => t.teacherId !== id));
    } catch (err: any) {
      console.error(err);
      setShowLoadingModal(false);
      setErrorModalData({
        title: "Chyba",
        message: err.message || "Chyba pri odstraňovaní používateľa.",
        type: "error",
      });
      setShowErrorModal(true);
    }
  };

  // ===========================
  // Filters & Pagination
  // ===========================
    const filteredStudents = students.filter((s) => {
      // Name search
      if (studentFilter.name && !(s.name || "").toLowerCase().includes(studentFilter.name.toLowerCase())) return false;

      // Faculty filter: compare by facultyId when available
      if (studentFilter.faculty) {
        if (!s.faculty || s.faculty.facultyId !== studentFilter.faculty) return false;
      }

      // Program filter: compare by programId when available
      if (studentFilter.programId) {
        if (!s.program || s.program.programId !== studentFilter.programId) return false;
      }

      // Email
      if (studentFilter.email) {
        const em = (s.user && (s.user as any).email) || (s as any).email || "";
        if (!em.toLowerCase().includes(studentFilter.email.toLowerCase())) return false;
      }

      // Field / study number
      if (studentFilter.field && !(s.studyNumber || "").includes(studentFilter.field)) return false;

      // Study type (if student object contains it)
      if (studentFilter.studyType) {
        const studentStudyType = (s as any).studyType;
        if (studentStudyType) {
          if (!studentStudyType.toLowerCase().includes(studentFilter.studyType.toLowerCase())) return false;
        } else {
          // fallback: check studyNumber if contains studyType string
          if (!(s.studyNumber || "").toLowerCase().includes(studentFilter.studyType.toLowerCase())) return false;
        }
      }

      return true;
    });

    const filteredTeachers = teachers.filter((t) => {
      // Faculty filter
      if (teacherFilter.faculty) {
        if (!t.faculty || t.faculty.facultyId !== teacherFilter.faculty) return false;
      }

      // Name filter
      if ((teacherFilter as any).name) {
        if (!t.name || !t.name.toLowerCase().includes(((teacherFilter as any).name as string).toLowerCase())) return false;
      }

      // Email filter
      if ((teacherFilter as any).email) {
        const em = (t.user && (t.user as any).email) || (t as any).email || "";
        if (!em.toLowerCase().includes(((teacherFilter as any).email as string).toLowerCase())) return false;
      }

      return true;
    });


  const pages =
    tab === "students"
      ? Math.ceil(filteredStudents.length / itemsPerPage)
      : Math.ceil(filteredTeachers.length / itemsPerPage);

  const displayedItems =
    tab === "students"
      ? filteredStudents.slice(
          (currentPage - 1) * itemsPerPage,
          currentPage * itemsPerPage
        )
      : filteredTeachers.slice(
          (currentPage - 1) * itemsPerPage,
          currentPage * itemsPerPage
        );

  const handlePageChange = (page: number) => setCurrentPage(page);

  // ===========================
  // Render
  // ===========================
  if (loading) return <p>Načítavam dáta...</p>;
  if (error) return <p className={styles.error}>{error}</p>;

  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>Správa používateľov</h1>

      {/* Tabs */}
      <div className={styles.tabs}>
        <button
          onClick={() => {
            setTab("students");
            setCurrentPage(1);
          }}
          className={tab === "students" ? styles.activeTab : ""}
        >
          Študenti
        </button>
        <button
          onClick={() => {
            setTab("teachers");
            setCurrentPage(1);
          }}
          className={tab === "teachers" ? styles.activeTab : ""}
        >
          Učitelia
        </button>
      </div>

      {/* Student Tab */}
      {tab === "students" && (
        <div className={styles.tabContent}>
          <div className={styles.filters}>
            <div className={styles.filterRow}>
              {/* action buttons on the left */}
              <div className={styles.actionsRow}>
                <button
                  className={`${styles.primaryButton} ${styles.small}`}
                  onClick={() => {
                    const draft: any = { ...studentFilterDraft };
                    if (searchField === "name") draft.name = searchValue;
                    if (searchField === "studyNumber") draft.field = searchValue;
                    if (searchField === "email") draft.email = searchValue;
                    setStudentFilter(draft);
                    setStudentFilterDraft(draft);
                  }}
                >
                  Použiť filtre
                </button>
                <button
                  className={`${styles.secondaryButton} ${styles.small}`}
                  onClick={() => {
                    setStudentFilterDraft({ faculty: "", programId: "", name: "", email: "", field: "", studyType: "" });
                    setSearchValue("");
                    setSearchField("name");
                    setStudentFilter({ faculty: "", programId: "", name: "", email: "", field: "", studyType: "" });
                  }}
                >
                  Reset
                </button>
              </div>

              {/* Combined search input with selector */}
              <div className={styles.searchGroup}>
                <select
                  className={styles.searchSelect}
                  value={searchField}
                  onChange={(e) => setSearchField(e.target.value as any)}
                  aria-label="Výber vyhľadávania"
                >
                  <option value="name">Meno</option>
                  <option value="studyNumber">Číslo štúdia</option>
                  <option value="email">Email</option>
                </select>
                <input
                  className={styles.searchInput}
                  type="text"
                  placeholder={
                    searchField === "name"
                      ? "Hľadať podľa mena"
                      : searchField === "studyNumber"
                      ? "Hľadať podľa čísla štúdia"
                      : "Hľadať podľa emailu"
                  }
                  value={searchValue}
                  onChange={(e) => setSearchValue(e.target.value)}
                />
              </div>

              {/* Faculty & program selects populated from server */}
              <select
                className={styles.filterSelect}
                value={studentFilterDraft.faculty}
                onChange={(e) => setStudentFilterDraft({ ...studentFilterDraft, faculty: e.target.value })}
                aria-label="Fakulta"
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
                value={studentFilterDraft.programId}
                onChange={(e) => setStudentFilterDraft({ ...studentFilterDraft, programId: e.target.value })}
                aria-label="Odbor"
              >
                <option value="">Všetky odbory</option>
                {programs.map((p) => (
                  <option key={p.programId} value={p.programId}>
                    {p.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          {/* Table toolbar with Add button integrated into list area */}
          <div className={styles.tableToolbar}>
            <div className={styles.tableTitle}>Zoznam študentov</div>
            <button className={`${styles.addButton} ${styles.small}`} onClick={() => navigate("/admin/students/add")}>+ Pridať študenta</button>
          </div>

          <table className={styles.table}>
            <thead>
              <tr>
                <th>Meno</th>
                <th>Email</th>
                <th>Číslo štúdia</th>
                <th>Telefón</th>
                <th>Akcie</th>
              </tr>
            </thead>
            <tbody>
              {displayedItems.map((s: any) => (
                <tr key={s.studentId}>
                  <td>{s.name}</td>
                  <td>{s.user?.email || s.email}</td>
                  <td>{s.studyNumber}</td>
                  <td>{s.phone}</td>
                  <td>
                    <button
                      className={styles.editButton}
                      onClick={() =>
                        navigate(`/admin/students/edit/${s.studentId}`)
                      }
                    >
                      Upraviť
                    </button>
                    <button
                      className={styles.deleteButton}
                      onClick={() => handleDelete("student", s.studentId, s.name)}
                    >
                      Odstrániť
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Teacher Tab */}
      {tab === "teachers" && (
        <div className={styles.tabContent}>
          <div className={styles.filters}>
            <div className={styles.filterRow}>
              <div className={styles.actionsRow}>
                <button
                  className={`${styles.primaryButton} ${styles.small}`}
                  onClick={() => {
                    const draft: any = { ...teacherFilterDraft };
                    if (teacherSearchField === "name") draft.name = teacherSearchValue;
                    if (teacherSearchField === "email") draft.email = teacherSearchValue;
                    setTeacherFilter(draft as any);
                  }}
                >
                  Použiť filtre
                </button>
                <button
                  className={`${styles.secondaryButton} ${styles.small}`}
                  onClick={() => {
                    setTeacherFilterDraft({ faculty: "", name: "", email: "" });
                    setTeacherSearchValue("");
                    setTeacherSearchField("name");
                    setTeacherFilter({ faculty: "", name: "", email: "" } as any);
                  }}
                >
                  Reset
                </button>
              </div>

              <div className={styles.searchGroup}>
                <select
                  className={styles.searchSelect}
                  value={teacherSearchField}
                  onChange={(e) => setTeacherSearchField(e.target.value as any)}
                  aria-label="Výber vyhľadávania učiteľov"
                >
                  <option value="name">Meno</option>
                  <option value="email">Email</option>
                </select>
                <input
                  className={styles.searchInput}
                  type="text"
                  placeholder={teacherSearchField === "name" ? "Hľadať podľa mena" : "Hľadať podľa emailu"}
                  value={teacherSearchValue}
                  onChange={(e) => setTeacherSearchValue(e.target.value)}
                />
              </div>

              <select
                className={styles.filterSelect}
                value={teacherFilterDraft.faculty}
                onChange={(e) => setTeacherFilterDraft({ ...teacherFilterDraft, faculty: e.target.value })}
              >
                <option value="">Všetky fakulty</option>
                {faculties.map((f) => (
                  <option key={f.facultyId} value={f.facultyId}>
                    {f.name}
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className={styles.tableToolbar}>
            <div className={styles.tableTitle}>Zoznam učiteľov</div>
            <button className={`${styles.addButton} ${styles.small}`} onClick={() => navigate("/admin/teachers/add")}>+ Pridať učiteľa</button>
          </div>

          <table className={styles.table}>
            <thead>
              <tr>
                <th>Meno</th>
                <th>Email</th>
                <th>Fakulta</th>
                <th>Pozícia</th>
                <th>Akcie</th>
              </tr>
            </thead>
            <tbody>
              {displayedItems.map((t: any) => (
                <tr key={t.teacherId}>
                  <td>{t.name}</td>
                  <td>{t.user?.email}</td>
                  <td>{t.faculty?.abbreviation}</td>
                  <td>{t.position}</td>
                  <td>
                    <button
                      className={styles.editButton}
                      onClick={() =>
                        navigate(`/admin/teachers/edit/${t.teacherId}`)
                      }
                    >
                      Upraviť
                    </button>
                    <button
                      className={styles.deleteButton}
                      onClick={() => handleDelete("teacher", t.teacherId, t.name)}
                    >
                      Odstrániť
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {/* Pagination */}
      <div className={styles.pagination}>
        {Array.from({ length: pages }, (_, i) => (
          <button
            key={i}
            className={i + 1 === currentPage ? styles.activePage : ""}
            onClick={() => handlePageChange(i + 1)}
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
