import React from "react";
import { Header } from "../components/Header";
import { AdminFacultyFormBody } from "../components/AdminFacultyFormBody";

export const AdminFacultyFormPage: React.FC = () => {
  return (
    <>
      <Header />
      <div style={{ padding: "20px", marginBottom: "40px" }}>
        <AdminFacultyFormBody />
      </div>
    </>
  );
};
