import React from "react";
import styles from "./GradesBody.module.css";
import type { GradeRecord } from "../types/Subject";

// --- Helper functions ---
const calculateCourseAverage = (record: GradeRecord) => {
  // Prefer explicit final/total points when present (finalPoints from backend)
  if (record.total !== undefined && record.total !== null) {
    return Number(record.total) || 0;
  }
  // Fallback to zapocet + skuska weighted average (legacy)
  const zapMax = record.zapocetMax ?? 40;
  const skMax = record.skuskaMax ?? 60;
  const zapScore = record.zapocet ?? 0;
  const skScore = record.skuska ?? 0;
  return ((zapScore / zapMax) * 40 + (skScore / skMax) * 60); // weighted 40/60
};

const calculateWeightedAverage = (records: GradeRecord[]) => {
  if (!records.length) return 0;
  const totalCredits = records.reduce(
    (acc, r) => acc + (r.course.credits ?? 1),
    0
  );
  const weightedSum = records.reduce(
    (acc, r) =>
      acc +
      (calculateCourseAverage(r) * (r.course.credits ?? 1)) / 100,
    0
  );
  return (weightedSum / totalCredits) * 100;
};

// --- Main component ---
interface EnrollmentPeriodLike {
  periodId?: string;
  academicYear?: string;
  semester?: "Winter" | "Summer";
  inProgress?: boolean;
}

interface GradesBodyProps {
  data: GradeRecord[];
  // `selectedPeriod` can be either a string in the format "<academicYear>||<Semester>"
  // or an EnrollmentPeriod-like object (e.g. passed from parent components).
  selectedPeriod?: string | EnrollmentPeriodLike | null;
  // Optional: provide a list of available periods so this component can render a selector
  periods?: EnrollmentPeriodLike[];
  // Optional callback invoked when the user chooses a different period (passes periodId or empty string)
  onPeriodChange?: (periodId: string | null) => void;
}

export const GradesBody: React.FC<GradesBodyProps> = ({ data, selectedPeriod }) => {
  // Debug: log incoming data and selected period
  // Debug logging removed for production UI
  // Compute visible grades for the requested period (if any)
  // Support either string "YYYY/YYYY||Semester" or an EnrollmentPeriod-like object
  let selYear = "";
  let selSemester: string | null = null;
  if (selectedPeriod) {
    if (typeof selectedPeriod === "string") {
      const parts = selectedPeriod.split("||");
      selYear = parts[0] ?? "";
      selSemester = parts[1] ?? null;
    } else {
      selYear = selectedPeriod.academicYear ?? "";
      selSemester = selectedPeriod.semester ?? null;
    }
    if (selSemester) selSemester = selSemester.toString();
  }

  const visibleGrades = selYear && selSemester
    ? data.filter((r) => (r.year === selYear) && (r.semester?.toString().toLowerCase() === selSemester?.toLowerCase()))
    : [];

  // Calculate averages
  const yearRecords = selYear ? data.filter((r) => r.year === selYear) : data;
  const yearAverage = calculateWeightedAverage(yearRecords);
  const semesterAverage = calculateWeightedAverage(visibleGrades);
  const overallAverage = calculateWeightedAverage(data);

  // If there are no grades for the selected period yet, show the enrolled subjects (data)
  const displayRows = visibleGrades.length > 0 ? visibleGrades : data;

  return (
    <div className={styles.container}>
      {/* Period selector moved to GradesPage to avoid duplication */}
      {/* Visible debug banner to help quickly see what the component received */}
      {/* debug banner removed */}

      {/* --- Table --- */}
      <table className={styles.gradeTable}>
        <thead>
          <tr>
            <th>Predmet</th>
            <th>Známka</th>
            <th>Rozloženie</th>
          </tr>
        </thead>
        <tbody>
          {displayRows.length > 0 ? (
            displayRows.map((rec) => (
              <tr key={rec.id || rec.course.id}>
                <td>{rec.course.name}</td>
                <td>{rec.grade ?? (isNaN(calculateCourseAverage(rec)) ? "0.00" : calculateCourseAverage(rec).toFixed(2))}</td>
                <td style={{ whiteSpace: "nowrap" }}>{(rec.course.zapocetPercent ?? "40%") + " / " + (rec.course.examPercent ?? "60%")}</td>
              </tr>
            ))
          ) : (
            <tr>
              <td colSpan={2}>Žiadne známky za vybrané obdobie.</td>
            </tr>
          )}
        </tbody>
      </table>

      {/* --- Averages --- */}
      <div className={styles.stats}>
        <div className={styles.statBox}>
          <h4>Priemer za semester</h4>
          <p>{semesterAverage.toFixed(2)}</p>
        </div>

        <div className={styles.statBox}>
          <h4>Priemer za rok {selYear}</h4>
          <p>{yearAverage.toFixed(2)}</p>
        </div>

        <div className={styles.statBox}>
          <h4>Celkový vážený priemer</h4>
          <p className={styles.highlight}>{overallAverage.toFixed(2)}</p>
        </div>
      </div>
    </div>
  );
};
