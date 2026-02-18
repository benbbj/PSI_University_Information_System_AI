import { Header } from "../components/Header";
import "../styles/LoginPage.css";
import { HousingPageBody } from "../components/HousingPageBody";

export const HousingPage = () => {

  return (
    <div className="pageWrapper">
        <Header/>
        <HousingPageBody/>
    </div>
  );
};
