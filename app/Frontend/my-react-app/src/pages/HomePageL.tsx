import { Header } from "../components/Header";
import "../styles/LoginPage.css";
import { HomePageLogged } from "../components/HomePageLogged";

export const HomePageL = () => {

  return (
    <div className="pageWrapper">
        <Header/>
        <HomePageLogged />
    </div>
  );
};
