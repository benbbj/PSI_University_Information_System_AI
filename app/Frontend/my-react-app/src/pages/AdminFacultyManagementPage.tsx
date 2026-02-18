import React from "react";
import { Header } from "../components/Header";
import { AdminFacultyManagementBody } from "../components/AdminFacultyManagementBody";

export const AdminFacultyManagementPage: React.FC = () => {
  return (
    <>
      <Header />
      <AdminFacultyManagementBody />
    </>
  );
};
