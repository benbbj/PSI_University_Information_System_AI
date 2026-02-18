import React from "react";
import { AdminRoomManagementBody } from "../components/AdminRoomManagementBody";
import { Header } from "../components/Header";

export const AdminRoomManagementPage: React.FC = () => {
  return (
    <div>
      <Header />
      <main
        style={{
          maxWidth: "1300px",
          margin: "2.5rem auto 4rem", 
          padding: "0 2rem", 
        }}
      >
        <AdminRoomManagementBody />
      </main>
    </div>
  );
};
