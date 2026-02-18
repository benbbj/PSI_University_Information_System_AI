import { Header } from "../components/Header";
import { TeacherDashboard } from "../components/TeacherDashboard";
import "../styles/LoginPage.css";

export const TeacherDashboardPage = () => {
  return (
    <div className="pageWrapper">
      <Header />
      <TeacherDashboard />
    </div>
  );
};
