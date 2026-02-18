import { Header } from "../components/Header";
import "../styles/LoginPage.css";
import { ProfilePageBody } from "../components/ProfilePageBody";

export const ProfilePage = () => {
  return (
    <div className="pageWrapper">
      <Header />
      <ProfilePageBody />
    </div>
  );
};
