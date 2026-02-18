import React from "react";
import { Header } from "../components/Header";
import { AdminStudentFormBody } from "../components/AdminStudentFormBody";

export const AdminStudentFormPage: React.FC = () => {
  return (
    <>
      <Header />
      <AdminStudentFormBody />
    </>
  );
};
