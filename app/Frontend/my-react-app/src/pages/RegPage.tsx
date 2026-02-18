import { Header } from "../components/Header";
import "../styles/LoginPage.css";
import { RegPageBody } from "../components/RegPageBody";

export const RegPage = () => {

  return (
    <div className="pageWrapper">
        <Header/>
        <RegPageBody/>
    </div>
  );
};
