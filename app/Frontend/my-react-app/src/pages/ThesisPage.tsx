import { ThesisBody } from "../components/ThesisBody";
import { Header } from "../components/Header";

interface Thesis {
  id: number;
  title: string;
  student: string;
  program: string;
  year: number;
  status: "Assigned" | "Available" | "Completed";
  supervisor: string;
}

export const ThesisPage = () => {
  const sampleTheses: Thesis[] = [
    {
      id: 1,
      title: "AI pre spracovanie obrazu",
      student: "Ján Novák",
      program: "Informatika",
      year: 2025,
      status: "Assigned",
      supervisor: "Dr. Kováč",
    },
    {
      id: 2,
      title: "Analýza blockchain sietí",
      student: "",
      program: "Kybernetika",
      year: 2025,
      status: "Available",
      supervisor: "Dr. Kováč",
    },
    {
      id: 3,
      title: "Robotické systémy pre priemysel",
      student: "Eva Horváthová",
      program: "Automatizácia",
      year: 2024,
      status: "Completed",
      supervisor: "Dr. Kováč",
    },
  ];

  return (
    <>
      <Header />
      <ThesisBody theses={sampleTheses} teacherName="Dr. Kováč" />
    </>
  );
};
