import * as Dialog from "@radix-ui/react-dialog";
import * as ScrollArea from "@radix-ui/react-scroll-area";
import { X, User } from "lucide-react";
import styles from "./Modal.module.css";
import type { Student } from "../types/User";
import React from "react";

interface SelectStudentModalProps {
  open: boolean;
  onClose: () => void;
  onConfirm: (selected: Student[]) => void;
  students: Student[];
}

export const SelectStudentModal: React.FC<SelectStudentModalProps> = ({
  open,
  onClose,
  onConfirm,
  students,
}) => {
  const [filter, setFilter] = React.useState("");
  const [selected, setSelected] = React.useState<Student[]>([]);

  const filtered = students.filter((s) =>
    s.user.username.toLowerCase().includes(filter.toLowerCase())
  );

  const toggle = (student: Student) => {
    setSelected((prev) =>
      prev.find((st) => st.studentId === student.studentId)
        ? prev.filter((st) => st.studentId !== student.studentId)
        : [...prev, student]
    );
  };

  return (
    <Dialog.Root open={open} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content className={styles.modal}>
          <div className={styles.header}>
            <h3>Vyber študentov</h3>
            <button onClick={onClose} className={styles.closeBtn}>
              <X size={20} />
            </button>
          </div>

          <input
            type="text"
            placeholder="Filtrovať študentov..."
            className={styles.search}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />

          <ScrollArea.Root className={styles.scroll}>
            <ScrollArea.Viewport className={styles.viewport}>
              <ul className={styles.list}>
                {filtered.map((s) => (
                  <li
                    key={s.studentId}
                    className={`${styles.item} ${
                      selected.find((st) => st.studentId === s.studentId) ? styles.selected : ""
                    }`}
                    onClick={() => toggle(s)}
                  >
                    <User size={16} /> {s.user.username} – {s.studentNumber}
                  </li>
                ))}
              </ul>
            </ScrollArea.Viewport>
          </ScrollArea.Root>

          <button
            className={styles.confirmBtn}
            onClick={() => {
              onConfirm(selected);
              onClose();
            }}
          >
            Potvrdiť výber
          </button>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
