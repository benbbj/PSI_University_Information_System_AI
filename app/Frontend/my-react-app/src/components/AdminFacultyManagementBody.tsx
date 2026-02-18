import React, { useEffect, useState } from "react";
import { useNavigate } from "react-router-dom";
import styles from "./AdminFacultyManagementBody.module.css";
import type { Faculty } from "../types/Faculty";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";
import ErrorModal from "./ErrorModal";

export const AdminFacultyManagementBody: React.FC = () => {
  const [faculties, setFaculties] = useState<Faculty[]>([]);
  const [searchText, setSearchText] = useState("");
  const [searchField, setSearchField] = useState<"name" | "abbreviation" | "dekan" | "description">("name");
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [currentPage, setCurrentPage] = useState(1);
  const itemsPerPage = 10;
  const navigate = useNavigate();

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

  // =====================================================
  // 🔹 Helper: Authenticated fetch
  // =====================================================
  const authFetch = async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem("token");
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    };

    const response = await fetch(url, { ...options, headers, credentials: "include" });
    if (!response.ok) {
      const msg = `HTTP ${response.status}: ${response.statusText}`;
      throw new Error(msg);
    }
    return response.json();
  };

  // =====================================================
  // 🔹 Fetch faculties from backend
  // =====================================================
  useEffect(() => {
    const fetchFaculties = async () => {
      try {
        const data: Faculty[] = await authFetch("http://localhost:8080/api/faculty");
        setFaculties(data);
        console.log("Fetched faculties:", data);
      } catch (err: any) {
        console.error("Failed to load faculties:", err);
        setError("Nepodarilo sa načítať fakulty.");
      } finally {
        setLoading(false);
      }
    };

    fetchFaculties();
  }, []);

  // Apply search filter before pagination
  const filteredFaculties = faculties.filter((f) => {
    if (!searchText) return true;
    const q = searchText.trim().toLowerCase();
    if (searchField === "name") return (f.name || "").toLowerCase().includes(q);
    if (searchField === "abbreviation") return ((f as any).abbreviation || "").toLowerCase().includes(q);
    if (searchField === "dekan") return (f.dekan?.name || "").toLowerCase().includes(q);
    return (f.description || "").toLowerCase().includes(q);
  });

  const totalPages = Math.max(1, Math.ceil(filteredFaculties.length / itemsPerPage));
  const displayedFaculties = filteredFaculties.slice(
    (currentPage - 1) * itemsPerPage,
    currentPage * itemsPerPage
  );

  // =====================================================
  // 🔹 Delete faculty (real backend DELETE)
  // =====================================================
  const handleDelete = (facultyId: string | number) => {
    setConfirmModalData({
      title: "Odstrániť fakultu",
      message: "Naozaj chcete odstrániť túto fakultu? Táto akcia je nevratná.",
      onConfirm: () => performDelete(facultyId),
    });
    setShowConfirmModal(true);
  };

  const performDelete = async (facultyId: string | number) => {
    setShowConfirmModal(false);
    
    try {
      setLoadingMessage("Odstraňujem fakultu...");
      setShowLoadingModal(true);
      
      const token = localStorage.getItem("token");
      const res = await fetch(`http://localhost:8080/api/faculty/${facultyId}`, {
        method: "DELETE",
        headers: {
          "Content-Type": "application/json",
          Authorization: token ? `Bearer ${token}` : "",
        },
      });

      setShowLoadingModal(false);

      if (!res.ok) {
        setErrorModalData({
          title: "Chyba",
          message: "Nepodarilo sa odstrániť fakultu. Skúste to znova.",
          type: "error",
        });
        setShowErrorModal(true);
        return;
      }

      // Refresh list after deletion
      setFaculties((prev) => prev.filter((f) => f.facultyId !== facultyId));
      
      setErrorModalData({
        title: "Úspech",
        message: "Fakulta bola úspešne odstránená!",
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

  // =====================================================
  // 🔹 Render
  // =====================================================
  if (loading) return <p className={styles.loading}>Načítavam...</p>;
  if (error) return <p className={styles.error}>{error}</p>;

  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>Správa fakúlt</h1>

      <div className={styles.controls}>
        <div className={styles.filterRow}>
          <div className={styles.searchGroup}>
            <select
              value={searchField}
              onChange={(e) => { setSearchField(e.target.value as any); setCurrentPage(1); }}
              className={styles.searchSelect}
            >
              <option value="name">Názov</option>
              <option value="abbreviation">Skratka</option>
              <option value="dekan">Dekán</option>
              <option value="description">Popis</option>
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

          <div className={styles.actionsRow}>
            <button
              className={styles.addButton}
              onClick={() => navigate("/admin/faculties/add")}
            >
              + Pridať fakultu
            </button>
          </div>
        </div>
      </div>

      <table className={styles.table}>
        <thead>
          <tr>
            <th>Názov fakulty</th>
            <th>Skratka</th>
            <th>Dekán</th>
            <th>Popis</th>
            <th>Akcie</th>
          </tr>
        </thead>
        <tbody>
          {displayedFaculties.length > 0 ? (
            displayedFaculties.map((f) => (
              <tr key={f.facultyId}>
                <td>{f.name}</td>
                <td>{(f as any).abbreviation || "—"}</td>
                <td>{f.dekan?.name ?? "—"}</td>
                <td>{f.description || "—"}</td>
                <td>
                <button
                  className={styles.editButton}
                  onClick={() => navigate(`/admin/faculties/edit/${f.facultyId}`)}
                >
                  Upraviť
                </button>
                  <button
                    className={styles.deleteButton}
                    onClick={() => handleDelete(f.facultyId)}
                  >
                    Odstrániť
                  </button>
                </td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={5} style={{ textAlign: "center", padding: "1rem" }}>
                Žiadne fakulty neboli nájdené.
              </td>
            </tr>
          )}
        </tbody>
      </table>

      {totalPages > 1 && (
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
