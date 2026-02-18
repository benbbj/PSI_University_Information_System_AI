import React, { useState } from "react";
import styles from "./AdminSystemSettingsBody.module.css";
import { Newspaper, Bell } from "lucide-react";
import { ActualitiesManager } from "./ActualitiesManager";
import { UpdatesManager } from "./UpdatesManager";

type TabType = "actualities" | "updates";

export const AdminSystemSettingsBody: React.FC = () => {
  const [activeTab, setActiveTab] = useState<TabType>("actualities");

  return (
    <div className={styles.container}>
      <div className={styles.header}>
        <h1 className={styles.heading}>Správa obsahu portálu</h1>
        <p className={styles.subheading}>
          Spravujte aktuality a aktualizácie pre študentov a učiteľov
        </p>
      </div>

      <div className={styles.tabsContainer}>
        <div className={styles.tabs}>
          <button
            className={`${styles.tab} ${
              activeTab === "actualities" ? styles.activeTab : ""
            }`}
            onClick={() => setActiveTab("actualities")}
          >
            <Newspaper size={20} />
            <span>Aktuality</span>
          </button>
          <button
            className={`${styles.tab} ${
              activeTab === "updates" ? styles.activeTab : ""
            }`}
            onClick={() => setActiveTab("updates")}
          >
            <Bell size={20} />
            <span>Aktualizácie</span>
          </button>
        </div>
      </div>

      <div className={styles.tabContent}>
        {activeTab === "actualities" && <ActualitiesManager />}
        {activeTab === "updates" && <UpdatesManager />}
      </div>
    </div>
  );
};
