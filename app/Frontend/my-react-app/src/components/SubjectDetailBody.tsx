import { useParams, useNavigate } from "react-router-dom";
import styles from "./SubjectDetailBody.module.css";
import type { Course, ScheduleUnit } from "../types/Subject";

export const SubjectDetailBody = () => {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();

  // 🧩 Example mock data based on your Course interface
  const course: Course = {
    id: Number(id),
    name: "Pokročilé softvérové inžinierstvo",
    code: "INF401",
    credits: 6,
    faculty: "FEI",
    odbor: "Informatika",
    type: "Ing.",
    year: 2,
    semester: "Zimný",
    selected: true,

    veduci: { name: "prof. Ing. Jaroslav Porubän, PhD.", faculty: "FEI" },
    lecturers: [{ name: "prof. Ing. Jaroslav Porubän, PhD.", faculty: "FEI" }],
    tutors: [],

    scheduleUnits: [
      {
        id: 1,
        course_id: Number(id),
        day: "Monday",
        start: "10:00",
        end: "11:30",
        location: "N9-201 (ZP1)",
        type: "P",
        lecturer: "prof. Ing. Jaroslav Porubän, PhD.",
        groups: [
          { id: 1, name: "01. sk", students: [] },
          { id: 2, name: "02. sk", students: [] },
          { id: 3, name: "03. sk", students: [] },
          { id: 4, name: "04. sk", students: [] },
          { id: 5, name: "05. sk", students: [] },
        ],
      },
    ],

    evaluationType: "Zápočet + Skúška",
    zapocetPercent: "40",
    examPercent: "60",
  };

  // Take first schedule unit as main info source (typical for course detail)
  const mainUnit: ScheduleUnit | undefined = course.scheduleUnits[0];

  return (
    <div className={styles.container}>
      <button onClick={() => navigate(-1)} className={styles.backButton}>
        ← Späť na rozvrh
      </button>

      <h2>{course.name}</h2>

      <div className={styles.infoSection}>
        <p>
          <strong>Vyučujúci:</strong>{" "}
          {course.lecturers.map((l) => l.name).join(", ")}
        </p>
        {mainUnit?.location && (
          <p>
            <strong>Miestnosť:</strong> {mainUnit.location}
          </p>
        )}
        {mainUnit?.type && (
          <p>
            <strong>Typ výučby:</strong> {mainUnit.type}
          </p>
        )}
        {mainUnit?.groups && mainUnit.groups.length > 0 && (
          <p>
            <strong>Skupiny:</strong>{" "}
            {mainUnit.groups.map((g) => g.name).join(", ")}
          </p>
        )}
      </div>

      <p className={styles.description}>
        Predmet sa zameriava na pokročilé princípy návrhu, vývoja a testovania
        softvérových systémov. Študenti získajú skúsenosti s návrhovými vzormi,
        integráciou a testovacím procesom.
      </p>
    </div>
  );
};
