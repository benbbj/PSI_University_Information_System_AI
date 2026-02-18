import { useState, useEffect } from "react";
import { Link, useNavigate } from "react-router-dom";
import { useAuth } from "../AuthContextx";
import { Menu, X, GraduationCap, ShieldCheck } from "lucide-react";
import styles from "./Header.module.css";

export const Header: React.FC = () => {
  const [currentTime, setCurrentTime] = useState(new Date());
  const [mobileOpen, setMobileOpen] = useState(false);
  const { isLoggedIn, user, logout } = useAuth();
  const navigate = useNavigate();

  const userRole = user?.role || "";
  const userName = user?.username || "";

  // 🕒 Update live time
  useEffect(() => {
    const timer = setInterval(() => setCurrentTime(new Date()), 1000);
    return () => clearInterval(timer);
  }, []);

  const handleLoginClick = () => navigate("/login");
  const handleLogoutClick = () => {
    logout();
    navigate("/");
  };

  // 👨‍🎓 Student navigation
  const studentMenu = [
    { label: "🏠 Úvod", path: "/" },
    { label: "🧾 Zápis a registrácia", path: "/registration" },
    { label: "📅 Rozvrh", path: "/schedule" },
    { label: "📊 Známky a GPA", path: "/grades" },
    { label: "🎓 Záverečná práca", path: "/thesis" },
    { label: "📁 Dokumenty", path: "/documents" },
    { label: "🏠 Ubytovanie", path: "/housing" },
    { label: "💳 Financie", path: "/finance" },
    { label: "💳 Skúšky", path: "/final-terms" },
    { label: "💼 Profil", path: "/profile" },
  ];

  // 👩‍🏫 Teacher navigation
  const teacherMenu = [
    { label: "🏠 Domov", path: "/" },
    { label: "📚 Kurzy a rozvrh", path: "/courses" },
    { label: "🧾 Hodnotenie", path: "/grading" },
    { label: "🎓 Záverečné práce", path: "/thesis-management" },
    { label: "💼 Profil", path: "/teacher-profile" },
  ];

  // 🛡️ Admin navigation
  const adminMenu = [
    { label: "🏠 Domov", path: "/" },
  ];

  // ✅ Choose menu based on user role
  const currentMenu =
    userRole === "admin"
      ? adminMenu
      : userRole === "teacher"
      ? teacherMenu
      : userRole === "student"
      ? studentMenu
      : [];

  // ✅ Portal title
  const portalTitle =
    userRole === "admin"
      ? "Administrátorský portál"
      : userRole === "teacher"
      ? "Portál vyučujúceho"
      : userRole === "student"
      ? "Študentský portál"
      : "Univerzitný informačný systém";

  const roleLabel =
    userRole === "admin"
      ? "Administrátor"
      : userRole === "teacher"
      ? "Vyučujúci"
      : userRole === "student"
      ? "Študent"
      : "Návštevník";

  return (
    <header className={styles.header}>
      <div className={styles.topbar}>
        <div className={styles.left}>
          <button
            className={styles.menuButton}
            onClick={() => setMobileOpen(!mobileOpen)}
          >
            {mobileOpen ? <X /> : <Menu />}
          </button>

          {userRole === "admin" ? (
            <ShieldCheck className={styles.logoIcon} />
          ) : (
            <GraduationCap className={styles.logoIcon} />
          )}

          <span className={styles.title}>{portalTitle}</span>
        </div>

        <div className={styles.right}>
          <span className={styles.time}>
            {currentTime.toLocaleDateString()} {currentTime.toLocaleTimeString()}
          </span>

          {isLoggedIn ? (
            <>
              <span className={styles.user}>
                👋 {userName} ({roleLabel})
              </span>
              <button className={styles.logoutBtn} onClick={handleLogoutClick}>
                Odhlásiť sa
              </button>
            </>
          ) : (
            <button className={styles.loginBtn} onClick={handleLoginClick}>
              Prihlásiť sa
            </button>
          )}
        </div>
      </div>

      {isLoggedIn && (
        <nav className={`${styles.nav} ${mobileOpen ? styles.open : ""}`}>
          {currentMenu.map((item) => (
            <Link
              key={item.path}
              to={item.path}
              className={styles.navLink}
              onClick={() => setMobileOpen(false)}
            >
              {item.label}
            </Link>
          ))}
        </nav>
      )}
    </header>
  );
};
