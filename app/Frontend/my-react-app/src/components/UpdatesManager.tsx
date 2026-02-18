import React, { useState, useEffect } from "react";
import styles from "./UpdatesManager.module.css";
import { Trash2, Plus, Package } from "lucide-react";
import LoadingModal from "./LoadingModal";
import ConfirmModal from "./ConfirmModal";
import ErrorModal from "./ErrorModal";

interface Update {
  id: string;
  version: string;
  description: string;
  dateReleased: string;
  isVisible: boolean;
}

export const UpdatesManager: React.FC = () => {
  const [updates, setUpdates] = useState<Update[]>([]);
  const [loading, setLoading] = useState(true);

  const [newUpdate, setNewUpdate] = useState({
    version: "",
    description: "",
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

  // Fetch updates from backend
  useEffect(() => {
    fetchUpdates();
  }, []);

  const fetchUpdates = async () => {
    try {
      setLoading(true);
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:8080/admin/system-update", {
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      if (response.ok) {
        const data = await response.json();
        setUpdates(data);
      } else {
        setErrorModalData({
          title: "Chyba načítania",
          message: "Nepodarilo sa načítať aktualizácie. Skúste to znova.",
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

  const handleAddUpdate = async () => {
    if (!newUpdate.version.trim() || !newUpdate.description.trim()) {
      setErrorModalData({
        title: "Neplatné údaje",
        message: "Vyplňte prosím všetky polia!",
        type: "warning",
      });
      setShowErrorModal(true);
      return;
    }

    try {
      setLoadingMessage("Pridávam aktualizáciu...");
      setShowLoadingModal(true);
      
      const token = localStorage.getItem("token");
      const response = await fetch("http://localhost:8080/admin/system-update", {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          version: newUpdate.version,
          description: newUpdate.description,
        }),
      });

      setShowLoadingModal(false);

      if (response.ok) {
        await fetchUpdates();
        setNewUpdate({ version: "", description: "" });
        setErrorModalData({
          title: "Úspech",
          message: "Aktualizácia bola úspešne pridaná!",
          type: "success",
        });
        setShowErrorModal(true);
      } else {
        setErrorModalData({
          title: "Chyba",
          message: "Nepodarilo sa pridať aktualizáciu. Skúste to znova.",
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

  const handleDeleteUpdate = (id: string) => {
    setConfirmModalData({
      title: "Odstrániť aktualizáciu",
      message: "Naozaj chcete odstrániť túto aktualizáciu? Táto akcia je nevratná.",
      onConfirm: () => performDeleteUpdate(id),
    });
    setShowConfirmModal(true);
  };

  const performDeleteUpdate = async (id: string) => {
    setShowConfirmModal(false);
    
    try {
      setLoadingMessage("Odstraňujem aktualizáciu...");
      setShowLoadingModal(true);
      
      const token = localStorage.getItem("token");
      const response = await fetch(`http://localhost:8080/admin/system-update/${id}`, {
        method: "DELETE",
        headers: {
          Authorization: `Bearer ${token}`,
        },
      });

      setShowLoadingModal(false);

      if (response.ok) {
        await fetchUpdates();
        setErrorModalData({
          title: "Úspech",
          message: "Aktualizácia bola úspešne odstránená!",
          type: "success",
        });
        setShowErrorModal(true);
      } else {
        setErrorModalData({
          title: "Chyba",
          message: "Nepodarilo sa odstrániť aktualizáciu. Skúste to znova.",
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
      <div className={styles.formCard}>
        <h3 className={styles.formTitle}>Pridať novú aktualizáciu</h3>
        <div className={styles.formGrid}>
          <div className={styles.inputGroup}>
            <label className={styles.label}>Verzia</label>
            <input
              type="text"
              className={styles.input}
              value={newUpdate.version}
              onChange={(e) =>
                setNewUpdate({ ...newUpdate, version: e.target.value })
              }
              placeholder="Napr. 1.2.0"
            />
          </div>

          <div className={`${styles.inputGroup} ${styles.fullWidth}`}>
            <label className={styles.label}>Popis zmien</label>
            <textarea
              className={styles.textarea}
              value={newUpdate.description}
              onChange={(e) =>
                setNewUpdate({ ...newUpdate, description: e.target.value })
              }
              placeholder="Zoznam nových funkcií a vylepšení..."
              rows={4}
            />
          </div>

          <button className={styles.addButton} onClick={handleAddUpdate}>
            <Plus size={20} />
            Pridať aktualizáciu
          </button>
        </div>
      </div>

      <div className={styles.listCard}>
        <h3 className={styles.listTitle}>
          História aktualizácií ({updates.length})
        </h3>
        {loading ? (
          <div className={styles.emptyState}>
            <p>Načítavam...</p>
          </div>
        ) : updates.length === 0 ? (
          <div className={styles.emptyState}>
            <p>Zatiaľ žiadne aktualizácie</p>
          </div>
        ) : (
          <div className={styles.itemsList}>
            {updates.map((update) => (
              <div key={update.id} className={styles.updateItem}>
                <div className={styles.itemTop}>
                  <div className={styles.versionBadge}>
                    <Package size={18} />
                    <span>v{update.version}</span>
                  </div>
                  <span className={styles.itemDate}>
                    {new Date(update.dateReleased).toLocaleDateString("sk-SK")}
                  </span>
                </div>
                <p className={styles.itemContent}>{update.description}</p>
                <div className={styles.itemBottom}>
                  <button
                    className={styles.deleteBtn}
                    onClick={() => handleDeleteUpdate(update.id)}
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
