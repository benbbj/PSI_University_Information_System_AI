import { Header } from "../components/Header";
import "../styles/LoginPage.css";
import { FinalThesisBody } from "../components/FinalThesisBody";
import { useEffect, useState } from "react";
import type { ThesisTheme, MyThesis } from "../types/Thesis";

export const FinalThesisPage = () => {
  const [availableThemes, setAvailableThemes] = useState<ThesisTheme[]>([]);
  const [myThesis, setMyThesis] = useState<MyThesis | undefined>(undefined);

  const authFetch = async (url: string, options: RequestInit = {}) => {
    const token = localStorage.getItem("token");
    const headers = {
      "Content-Type": "application/json",
      ...(token ? { Authorization: `Bearer ${token}` } : {}),
      ...options.headers,
    };

    const res = await fetch(url, { ...options, headers, credentials: "include" });
    if (!res.ok) throw new Error(`HTTP ${res.status}: ${res.statusText}`);
    return res.json();
  };

  useEffect(() => {
    const fetchData = async () => {
      try {
        // Prefer to fetch available theses for the enrollment period that is currently in progress
        let themes: any[] = [];
        try {
          const periods: any[] = await authFetch("http://localhost:8080/admin/enrollment-periods/active");
          // find a period for subject enrollment (thesis belongs to subject type)
          const subjPeriod = (periods || []).find((p: any) => p.enrollmentType && p.enrollmentType.toString().toLowerCase().includes("subject"));
          if (subjPeriod && subjPeriod.periodId) {
            themes = await authFetch(`http://localhost:8080/student/thesis/available?periodId=${subjPeriod.periodId}`);
          } else {
            themes = await authFetch("http://localhost:8080/student/thesis/available");
          }
        } catch (err) {
          // if fetching periods fails or endpoint is restricted, fall back to default available endpoint
          console.warn("Could not fetch enrollment periods, falling back to default thesis endpoint:", err);
          themes = await authFetch("http://localhost:8080/student/thesis/available");
        }
        const mapped: ThesisTheme[] = themes.map(t => ({
          title: t.title,
          description: t.description,
          teacher: t.supervisorName || t.consultantName || "",
          field: t.programName || t.department || undefined,
          faculty: t.facultyName || undefined,
          credits: undefined,
          requirements: undefined,
        }));
        setAvailableThemes(mapped);

        const my: any = await authFetch("http://localhost:8080/student/thesis/my");
        if (my) {
          const mt: MyThesis = {
            id: my.thesisId,
            title: my.title,
            subtitle: my.subtitle,
            type: my.type,
            description: my.description,
            teacher: my.supervisorName || "",
            opponent: my.opponentName || undefined,
            consultant: my.consultantName || undefined,
            department: my.department || undefined,
            languagePrimary: my.primaryLang || undefined,
            languageSecondary: my.secondaryLang || undefined,
            keywords: my.keywords ? (Array.isArray(my.keywords) ? my.keywords : (my.keywords + "").split(",")) : undefined,
            instructions: my.instructions || undefined,
            additionalInfo: my.additionalInfo || undefined,
            abstract: my.abstract || undefined,
            originalityCheckDate: my.originalityCheckDate || undefined,
            originalityScore: my.originalityScore || undefined,
            originalityLink: my.originalityLink || undefined,
            status: my.status || "In Progress",
            deadline: my.deadline || undefined,
          };
          setMyThesis(mt);
        }
      } catch (err) {
        console.error("Failed to load theses:", err);
      }
    };

    fetchData();
  }, []);

  return (
    <div className="pageWrapper">
      <Header />
      <FinalThesisBody availableThemes={availableThemes} myThesis={myThesis} />
    </div>
  );
};
