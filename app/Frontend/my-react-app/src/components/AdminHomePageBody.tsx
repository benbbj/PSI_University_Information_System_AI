import React from "react";
import styles from "./AdminHomePageBody.module.css";
import {
  Users,
  BookOpen,
  Building,
  Building2,
  Settings,
  GraduationCap,
  ClipboardList,
} from "lucide-react";
import { DashboardCard } from "./DashboardCard";

export const AdminHomePageBody: React.FC = () => {
  return (
    <div className={styles.container}>
      <h1 className={styles.heading}>🏛️ Administrátorský panel TUKE</h1>
      <p className={styles.subheading}>
        Spravujte používateľov, fakulty, kurzy a študijné odbory.
      </p>

      <div className={styles.dashboardGrid}>
        <DashboardCard
          icon={Users}
          title="Správa používateľov"
          description="Pridávajte, upravujte a spravujte študentov a vyučujúcich."
          linkTo="/admin/users"
        />

        <DashboardCard
          icon={BookOpen}
          title="Kurzy a predmety"
          description="Vytvárajte a spravujte predmety pre jednotlivé ročníky a fakulty."
          linkTo="/admin/courses"
        />

        <DashboardCard
          icon={Building}
          title="Fakulty"
          description="Pridajte nové fakulty, katedry alebo upravte existujúce."
          linkTo="/admin/faculties"
        />

        <DashboardCard
          icon={GraduationCap}
          title="Správa odborov"
          description="Spravujte študijné odbory, typy štúdia a predmety pre jednotlivé roky a semestre."
          linkTo="/admin/programs"
        />

        <DashboardCard
          icon={Building2}
          title="Správa miestností"
          description="Prezrite si zoznam miestností, ich kapacitu a pridávajte rozvrhové jednotky."
          linkTo="/admin/rooms"
        />

        {/* Removed: Správa skupín študentov per request */}

        <DashboardCard
          icon={ClipboardList}
          title="Správa semestrov a zápisov"
          description="Spravujte zápisové obdobia pre predmety a rozvrhové jednotky."
          linkTo="/admin/enrollment-management"
        />

        <DashboardCard
          icon={Settings}
          title="Systémové nastavenia"
          description="Konfigurujte všeobecné parametre školského systému."
          linkTo="/admin/settings"
          buttonText="Nastaviť"
        />
      </div>
    </div>
  );
};
