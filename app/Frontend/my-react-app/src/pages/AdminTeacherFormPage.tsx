import React from "react";
import { Header } from "../components/Header";
import { AdminTeacherFormBody } from "../components/AdminTeacherFormBody";

export const AdminTeacherFormPage: React.FC = () => {
  return (
    <>
      <Header />
      <AdminTeacherFormBody />
    </>
  );
};
