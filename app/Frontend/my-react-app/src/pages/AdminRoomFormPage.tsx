import React from "react";
import { Header } from "../components/Header";
import { AdminRoomFormBody } from "../components/AdminRoomFormBody";

export const AdminRoomFormPage: React.FC = () => {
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
        <AdminRoomFormBody />
      </main>
    </div>
  );
};
