import * as Dialog from "@radix-ui/react-dialog";
import * as ScrollArea from "@radix-ui/react-scroll-area";
import { X } from "lucide-react";
import styles from "./Modal.module.css";
import React from "react";

interface SelectSubjectModalProps {
  open: boolean;
  onClose: () => void;
  onSelect: (subject: string) => void;
  availableSubjects: string[];
}

export const SelectSubjectModal: React.FC<SelectSubjectModalProps> = ({
  open,
  onClose,
  onSelect,
  availableSubjects,
}) => {
  const [filter, setFilter] = React.useState("");

  const filtered = availableSubjects.filter((s) =>
    s.toLowerCase().includes(filter.toLowerCase())
  );

  return (
    <Dialog.Root open={open} onOpenChange={onClose}>
      <Dialog.Portal>
        <Dialog.Overlay className={styles.overlay} />
        <Dialog.Content
          className={styles.modal}
          aria-describedby={undefined} // ✅ prevent "Missing Description" warning
        >
          {/* ✅ Accessibility title */}
          <Dialog.Title asChild>
            <div className={styles.header}>
              <h3>Vyber predmet</h3>
              <button onClick={onClose} className={styles.closeBtn}>
                <X size={20} />
              </button>
            </div>
          </Dialog.Title>

          <Dialog.Description asChild>
            <p className="sr-only">Vyber predmet zo zoznamu predmetov nižšie</p>
          </Dialog.Description>

          <input
            type="text"
            placeholder="Filtrovať predmety..."
            className={styles.search}
            value={filter}
            onChange={(e) => setFilter(e.target.value)}
          />

          <ScrollArea.Root className={styles.scroll}>
            <ScrollArea.Viewport className={styles.viewport}>
              <ul className={styles.list}>
                {filtered.map((subject) => (
                  <li
                    key={subject}
                    onClick={() => {
                      onSelect(subject);
                      onClose();
                    }}
                    className={styles.item}
                  >
                    {subject}
                  </li>
                ))}
              </ul>
            </ScrollArea.Viewport>

            {/* ✅ Visible scrollbar */}
            <ScrollArea.Scrollbar
              orientation="vertical"
              className={styles.scrollbar}
            >
              <ScrollArea.Thumb className={styles.thumb} />
            </ScrollArea.Scrollbar>
            <ScrollArea.Corner />
          </ScrollArea.Root>
        </Dialog.Content>
      </Dialog.Portal>
    </Dialog.Root>
  );
};
