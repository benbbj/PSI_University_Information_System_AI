import { Header } from "../components/Header";
import "../styles/LoginPage.css";
import { FinalTermsListBody } from "../components/FinalTermsListBody";

export const FinalTermsListPage = () => {
  return (
    <div className="pageWrapper">
      <Header />
      <FinalTermsListBody lecturer="" />
    </div>
  );
};
