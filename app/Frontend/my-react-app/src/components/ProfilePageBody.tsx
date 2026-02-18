import styles from "./ProfilePageBody.module.css";
import type { Student } from "../types/User";
import { useEffect, useState } from "react";

export const ProfilePageBody = () => {
  const [profile, setProfile] = useState<Student | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const authFetch = async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem("token");
    const headers: Record<string, string> = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...((options && options.headers) as Record<string, string>),
    };

    const res = await fetch(url, { ...options, headers, credentials: "include" });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    return res.json();
  };

  useEffect(() => {
    const loadProfile = async () => {
      try {
        setLoading(true);
        const data: Student = await authFetch("http://localhost:8080/api/students/me");
        setProfile(data);
      } catch (err: any) {
        console.error("Failed to load profile:", err);
        setError(err?.message || "Failed to load profile");
      } finally {
        setLoading(false);
      }
    };

    loadProfile();
  }, []);

  if (loading) return <div className={styles.pageContainer}><h1>Načítavam profil…</h1></div>;
  if (error) return <div className={styles.pageContainer}><h1>Chyba: {error}</h1></div>;
  if (!profile) return <div className={styles.pageContainer}><h1>Profil neexistuje</h1></div>;

  return (
    <div className={styles.pageContainer}>
      <h1>👤 Osobný profil</h1>

      {/* Basic Info */}
      <section className={styles.section}>
        <h2>🪪 Osobné údaje</h2>
        <div className={styles.infoGrid}>
          <p><strong>Meno a priezvisko:</strong> {profile.name}</p>
          <p><strong>Číslo čipovej karty:</strong> {profile.chipCard || "N/A"}</p>
          <p><strong>Číslo študenta:</strong> {profile.studentNumber || "N/A"}</p>
          <p><strong>Číslo štúdia:</strong> {profile.studyNumber || "N/A"}</p>
          <p><strong>Dátum narodenia:</strong> {profile.birthDate || "N/A"}</p>
          <p><strong>Miesto narodenia:</strong> {profile.birthPlace || "N/A"}</p>
          <p><strong>Rodné číslo:</strong> {profile.personalId || "N/A"}</p>
          <p><strong>Číslo OP:</strong> {profile.idCard || "N/A"}</p>
          <p><strong>Číslo pasu:</strong> {profile.passport || "N/A"}</p>
          <p><strong>Štátna príslušnosť:</strong> {profile.nationality || "N/A"}</p>
          <p><strong>Rodinný stav:</strong> {profile.maritalStatus || "N/A"}</p>
          <p><strong>Zdravotná spôsobilosť:</strong> {profile.healthStatus || "N/A"}</p>
        </div>
      </section>

      {/* Address */}
      <section className={styles.section}>
        <h2>🏠 Adresy</h2>
        <p><strong>Trvalé bydlisko:</strong> {profile.permanentAddress || "N/A"}</p>
        <p><strong>Poštová adresa:</strong> {profile.postalAddress || "N/A"}</p>
      </section>

      {/* Contact Info */}
      <section className={styles.section}>
        <h2>📞 Kontaktné údaje</h2>
        <p><strong>Tel. kontakt:</strong> {profile.phone || "N/A"}</p>
        <p><strong>Email kontakt:</strong> {profile.user?.email || "N/A"}</p>
      </section>

      {/* Consents */}
      <section className={styles.section}>
        <h2>📜 Súhlasy</h2>
        <p><strong>Spracovanie osobných údajov:</strong> {profile.consentData || "N/A"}</p>
        <p><strong>Zasielanie firemných ponúk:</strong> {profile.consentOffers || "N/A"}</p>
      </section>

      {/* Payment Symbols */}
      <section className={styles.section}>
        <h2>💳 Variabilné symboly</h2>
        <p><strong>Platby za štúdium:</strong> {(profile.variableSymbolStudy && profile.variableSymbolStudy.length > 0) ? profile.variableSymbolStudy.join(", ") : "N/A"}</p>
      </section>

      {/* Security Info */}
      <section className={styles.section}>
        <h2>🔒 Bezpečnostné informácie</h2>
        <p><strong>Užívateľské meno:</strong> {profile.user?.username || "N/A"}</p>
        <p><strong>Úloha:</strong> {profile.user?.role || "N/A"}</p>
        <p><strong>Stav účtu:</strong> {profile.user?.isActive ? "Aktívny" : "Neaktívny"}</p>
        <p><strong>Dátum vytvorenia účtu:</strong> {profile.user?.createdAt ? new Date(profile.user.createdAt).toLocaleString() : "N/A"}</p>
        <p><strong>Posledné prihlásenie:</strong> {profile.user?.lastLogin ? new Date(profile.user.lastLogin).toLocaleString() : "N/A"}</p>
      </section>

      <div className={styles.warningBox}>
        <strong>Upozornenie:</strong> V prípade nesprávnosti údajov je potrebné
        kontaktovať študijné oddelenie za účelom nápravy.
      </div>
    </div>
  );
};
