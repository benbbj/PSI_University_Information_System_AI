import React from "react";
import { Link } from "react-router-dom";
import styles from "./DashboardCard.module.css";
import type { LucideIcon } from "lucide-react";

interface DashboardCardProps {
  icon: LucideIcon;
  title: string;
  description: string;
  linkTo: string;
  buttonText?: string;
}

export const DashboardCard: React.FC<DashboardCardProps> = ({
  icon: Icon,
  title,
  description,
  linkTo,
  buttonText = "Otvoriť",
}) => {
  return (
    <div className={styles.card}>
      <div className={styles.iconWrapper}>
        <Icon className={styles.icon} />
      </div>
      <h2 className={styles.title}>{title}</h2>
      <p className={styles.description}>{description}</p>
      <Link to={linkTo} className={styles.button}>
        {buttonText}
      </Link>
    </div>
  );
};
