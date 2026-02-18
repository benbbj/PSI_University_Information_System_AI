import React from "react";
import { AlertTriangle, X } from "lucide-react";
import styles from "./ErrorModal.module.css";

interface ErrorModalProps {
  isOpen: boolean;
  title?: string;
  message: string;
  onClose: () => void;
  type?: "error" | "warning" | "success";
}

const ErrorModal: React.FC<ErrorModalProps> = ({
  isOpen,
  title,
  message,
  onClose,
  type = "error",
}) => {
  if (!isOpen) return null;

  const defaultTitles = {
    error: "Chyba",
    warning: "Upozornenie",
    success: "Úspech",
  };

  return (
    <div className={styles.modalOverlay} onClick={onClose}>
      <div className={styles.modalContent} onClick={(e) => e.stopPropagation()}>
        <button className={styles.closeButton} onClick={onClose}>
          <X size={24} />
        </button>
        <div className={`${styles.iconContainer} ${styles[type]}`}>
          <AlertTriangle size={48} />
        </div>
        <h2 className={styles.title}>{title || defaultTitles[type]}</h2>
        <p className={styles.message}>{message}</p>
        <button className={`${styles.okButton} ${styles[type]}`} onClick={onClose}>
          Zavrieť
        </button>
      </div>
    </div>
  );
};

export default ErrorModal;
