import { Header } from "../components/Header";
import { DocumentsBody } from "../components/DocumentsBody";

export interface DocumentItem {
  name: string;
  description?: string;
  fileUrl: string; // link to the PDF or DOCX
}

export const DocumentsPage = () => {
  const documents: DocumentItem[] = [
    { name: "Študijný plán", description: "Prehľad predmetov a kreditov", fileUrl: "/docs/studijny_plan.pdf" },
    { name: "Pravidlá štúdia", description: "Študijný poriadok fakulty", fileUrl: "/docs/pravidla_studia.pdf" },
    { name: "Žiadosť o zápis", description: "Formulár pre zápis predmetov", fileUrl: "/docs/zapis_form.pdf" },
    { name: "Potvrdenie o štúdiu", description: "Pre banky, úrady, alebo školy", fileUrl: "/docs/potvrdenie.pdf" },
  ];

  return (
    <div className="pageWrapper">
      <Header />
      <DocumentsBody documents={documents} />
    </div>
  );
};
