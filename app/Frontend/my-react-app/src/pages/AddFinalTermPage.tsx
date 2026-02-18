import { Header } from "../components/Header";
import "../styles/LoginPage.css";
import { AddFinalTermBody } from "../components/AddFinalTermBody";

export const AddFinalTermPage = () => {
  return (
    <div className="pageWrapper">
      <Header />
      <AddFinalTermBody lecturer="" />
    </div>
  );
};
