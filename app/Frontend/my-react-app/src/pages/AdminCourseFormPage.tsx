import React from "react";
import { Header } from "../components/Header";
import { AdminCourseFormBody } from "../components/AdminCourseFormBody";

export const AdminCourseFormPage: React.FC = () => {
  return (
    <>
      <Header />
      <AdminCourseFormBody />
    </>
  );
};
