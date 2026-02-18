import React from "react";
import { Header } from "../components/Header";
import { AdminSystemSettingsBody } from "../components/AdminSystemSettingsBody";

export const AdminSystemSettingsPage: React.FC = () => {
  return (
    <>
      <Header />
      <AdminSystemSettingsBody />
    </>
  );
};
