import React from "react";
import { Header } from "../components/Header";
import { AdminCourseManagementBody } from "../components/AdminCourseManagementBody";

export const AdminCourseManagementPage: React.FC = () => {
  return (
    <>
      <Header />
      <AdminCourseManagementBody />
    </>
  );
};
