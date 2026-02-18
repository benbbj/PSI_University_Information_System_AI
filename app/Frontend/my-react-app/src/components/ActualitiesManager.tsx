import React, { useState, useEffect } from "react";
import styles from "./ActualitiesManager.module.css";
import { Trash2, Plus } from "lucide-react";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";
import ErrorModal from "./ErrorModal";

interface Actuality {
  id: string;
  title: string;
  content: string;
  datePublished: string;
  target: "student" | "teacher" | "both";
  isActive: boolean;
}

export const ActualitiesManager: React.FC = () => {
  const [actualities, setActualities] = useState<Actuality[]>([]);
  const [loading, setLoading] = useState(true);

  const [newActuality, setNewActuality] = useState({
    title: "",
    content: "",
    target: "both" as "student" | "teacher" | "both",
  });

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

  // Fetch actualities from backend
  useEffect(() => {
    fetchActualities();
  }, []);

  const fetchActualities = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:8080/admin/actuality", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setActualities(data);
      } else {
        setErrorModalData({
          title: "Chyba načítania",
          message: "Nepodarilo sa načítať aktuality. Skúste to znova.",
          type: "error",
        });
        setShowErrorModal(true);
      }
    } catch (error) {
      setErrorModalData({
        title: "Chyba pripojenia",
        message: "Nepodarilo sa pripojiť k serveru. Skontrolujte pripojenie.",
        type: "error",
      });
      setShowErrorModal(true);
    } finally {
      setLoading(false);
    }
  };

  const handleAddActuality = async () => {
    if (!newActuality.title.trim() || !newActuality.content.trim()) {
      setErrorModalData({
        title: "Neplatné údaje",
        message: "Vyplňte prosím všetky polia!",
        type: "warning",
      });
      setShowErrorModal(true);
      return;
    }

    try {
      setLoadingMessage("Pridávam aktualitu...");
      setShowLoadingModal(true);
      
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:8080/admin/actuality", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          title: newActuality.title,
          content: newActuality.content,
          target: newActuality.target,
        }),
      });

      setShowLoadingModal(false);

      if (response.ok) {
        await fetchActualities();
        setNewActuality({ title: "", content: "", target: "both" });
        setErrorModalData({
          title: "Úspech",
          message: "Aktualita bola úspešne pridaná!",
          type: "success",
        });
        setShowErrorModal(true);
      } else {
        setErrorModalData({
          title: "Chyba",
          message: "Nepodarilo sa pridať aktualitu. Skúste to znova.",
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

  const handleDeleteActuality = (id: string) => {
    setConfirmModalData({
      title: "Odstrániť aktualitu",
      message: "Naozaj chcete odstrániť túto aktualitu? Táto akcia je nevratná.",
      onConfirm: () => performDeleteActuality(id),
    });
    setShowConfirmModal(true);
  };

  const performDeleteActuality = async (id: string) => {
    setShowConfirmModal(false);
    
    try {
      setLoadingMessage("Odstraňujem aktualitu...");
      setShowLoadingModal(true);
      
      const token = localStorage.getItem("token");
      const response = await fetch(`http://localhost:8080/admin/actuality/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setShowLoadingModal(false);

      if (response.ok) {
        await fetchActualities();
        setErrorModalData({
          title: "Úspech",
          message: "Aktualita bola úspešne odstránená!",
          type: "success",
        });
        setShowErrorModal(true);
      } else {
        setErrorModalData({
          title: "Chyba",
          message: "Nepodarilo sa odstrániť aktualitu. Skúste to znova.",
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

  const getTargetLabel = (target: string) => {
    switch (target) {
      case "both":
        return "Všetci";
      case "student":
        return "Študenti";
      case "teacher":
        return "Učitelia";
      default:
        return "";
    }
  };

  const getTargetColor = (target: string) => {
    switch (target) {
      case "both":
        return styles.badgeBoth;
      case "student":
        return styles.badgeStudent;
      case "teacher":
        return styles.badgeTeacher;
      default:
        return "";
    }
  };

  return (
    <div className={styles.container}>
      <div className={styles.formCard}>
        <h3 className={styles.formTitle}>Pridať novú aktualitu</h3>
        <div className={styles.formGrid}>
          <div className={styles.inputGroup}>
            <label className={styles.label}>Názov aktuality</label>
            <input
              type="text"
              className={styles.input}
              value={newActuality.title}
              onChange={(e) =>
                setNewActuality({ ...newActuality, title: e.target.value })
              }
              placeholder="Napr. Začiatok skúškového obdobia"
            />
          </div>

          <div className={styles.inputGroup}>
            <label className={styles.label}>Zobrazovať pre</label>
            <select
              className={styles.select}
              value={newActuality.target}
              onChange={(e) =>
                setNewActuality({
                  ...newActuality,
                  target: e.target.value as "student" | "teacher" | "both",
                })
              }
            >
              <option value="both">Študentov aj učiteľov</option>
              <option value="student">Len študentov</option>
              <option value="teacher">Len učiteľov</option>
            </select>
          </div>

          <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
            <label className={styles.label}>Obsah</label>
            <textarea
              className={styles.textarea}
              value={newActuality.content}
              onChange={(e) =>
                setNewActuality({ ...newActuality, content: e.target.value })
              }
              placeholder="Podrobný popis aktuality..."
              rows={4}
            />
          </div>

          <button className={styles.addButton} onClick={handleAddActuality}>
            <Plus size={20} />
            Pridať aktualitu
          </button>
        </div>
      </div>

      <div className={styles.listCard}>
        <h3 className={styles.listTitle}>
          Zoznam aktualít ({actualities.length})
        </h3>
        {loading ? (
          <div className={styles.emptyState}>
            <p>Načítavam...</p>
          </div>
        ) : actualities.length === 0 ? (
          <div className={styles.emptyState}>
            <p>Zatiaľ žiadne aktuality</p>
          </div>
        ) : (
          <div className={styles.itemsList}>
            {actualities.map((actuality) => (
              <div key={actuality.id} className={styles.actualityItem}>
                <div className={styles.itemTop}>
                  <h4 className={styles.itemTitle}>{actuality.title}</h4>
                  <span className={`${styles.badge} ${getTargetColor(actuality.target)}`}>
                    {getTargetLabel(actuality.target)}
                  </span>
                </div>
                <p className={styles.itemContent}>{actuality.content}</p>
                <div className={styles.itemBottom}>
                  <span className={styles.itemDate}>
                    {new Date(actuality.datePublished).toLocaleDateString("sk-SK")}
                  </span>
                  <button
                    className={styles.deleteBtn}
                    onClick={() => handleDeleteActuality(actuality.id)}
                  >
                    <Trash2 size={16} />
                    Odstrániť
                  </button>
                </div>
              </div>
            ))}
          </div>
        )}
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
