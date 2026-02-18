import React from "react";
import { Header } from "../components/Header";
import { AdminHomePageBody } from "../components/AdminHomePageBody";

export const AdminHomePage: React.FC = () => {
  return (
    <>
      <Header />
      <AdminHomePageBody />
    </>
  );
};
