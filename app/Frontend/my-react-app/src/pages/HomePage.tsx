import { Header } from "../components/Header";
import "../styles/LoginPage.css";
import { HomePageBody } from "../components/HomePageBody";

export const HomePage = () => {

  return (
    <div className="pageWrapper">
        <Header/>
        <HomePageBody/>
    </div>
  );
};
