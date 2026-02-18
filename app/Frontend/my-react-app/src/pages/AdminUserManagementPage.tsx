import React from "react";
import { Header } from "../components/Header";
import { AdminUserManagementBody } from "../components/AdminUserManagementBody";

export const AdminUserManagementPage: React.FC = () => {
  return (
    <>
      <Header />
      <AdminUserManagementBody />
    </>
  );
};
