import { Header } from "../components/Header";
import { SubjectDetailBody } from "../components/SubjectDetailBody";
import "../styles/LoginPage.css";

export const SubjectDetailPage: React.FC = () => {
  return (
    <div className="pageWrapper">
      <Header />
      <SubjectDetailBody />
    </div>
  );
};
