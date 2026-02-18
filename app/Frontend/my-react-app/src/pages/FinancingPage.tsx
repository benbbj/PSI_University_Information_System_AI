import { Header } from "../components/Header";
import "../styles/LoginPage.css";
import { FinancingPageBody } from "../components/FinancingPageBody";

export const FinancingPage = () => {
  return (
    <div className="pageWrapper">
      <Header />
      <FinancingPageBody />
    </div>
  );
};
