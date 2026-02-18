import React from "react";
import styles from "./DocumentsBody.module.css";

export interface DocumentItem {
  name: string;
  description?: string;
  fileUrl: string; 
}

interface DocumentsBodyProps {
  documents: DocumentItem[];
}

export const DocumentsBody: React.FC<DocumentsBodyProps> = ({ documents }) => {
  return (
    <div className={styles.container}>
      <h2 className={styles.title}>Študijné Dokumenty</h2>
      <p className={styles.subtitle}>
        Všetky potrebné dokumenty pre tvoje štúdium. Môžeš si ich stiahnuť alebo vytlačiť.
      </p>

      <div className={styles.docsGrid}>
        {documents.map((doc, index) => (
          <div
            key={index}
            className={styles.docCard}
            style={{ animationDelay: `${index * 0.1}s` }}
          >
            <h3 className={styles.docName}>{doc.name}</h3>
            {doc.description && <p className={styles.docDesc}>{doc.description}</p>}
            <div className={styles.actions}>
              <a
                href={doc.fileUrl}
                target="_blank"
                rel="noopener noreferrer"
                className={styles.downloadBtn}
              >
                📥 Stiahnuť
              </a>
              <button
                className={styles.printBtn}
                onClick={() => {
                  const win = window.open(doc.fileUrl, "_blank");
                  win?.print();
                }}
              >
                🖨 Vytlačiť
              </button>
            </div>
          </div>
        ))}
      </div>
    </div>
  );
};
