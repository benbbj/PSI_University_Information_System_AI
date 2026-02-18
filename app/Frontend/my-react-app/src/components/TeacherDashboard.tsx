import { useState, useEffect } from "react";
import styles from "./TeacherDashboard.module.css";
import { useAuth } from "../AuthContextx";
import LoadingModal from "./LoadingModal";
import ErrorModal from "./ErrorModal";
import ConfirmModal from "./ConfirmModal";

interface Subject {
  subjectId: string;
  name: string;
  code: string;
  credits: number;
  evaluationType: string;
  zapocetPercent: string;
  examPercent: string;
  studentCount: number;
  role: string;
  semester?: "Winter" | "Summer" | string;
  year?: number | string;
}

interface StudentGrade {
  studentId: string;
  studentName: string;
  email: string;
  gradeId: string | null;
  // Numeric points (0-100)
  zapocetPoints: number | null;
  examPoints: number | null;
  finalPoints: number | null;
  // Letter grades (calculated from points)
  finalGrade: string | null;
  // Dates
  zapocetDate: string | null;
  examDate: string | null;
  finalGradeDate: string | null;
  notes: string | null;
}

export const TeacherDashboard: React.FC = () => {
  const { user } = useAuth();
  const [periods, setPeriods] = useState<{
    periodId: string;
    name: string;
    enrollmentType: string;
    academicYear: string;
    semester: "Winter" | "Summer";
    isActive: boolean;
  }[]>([]);
  const [selectedPeriod, setSelectedPeriod] = useState<{
    periodId: string;
    name: string;
    enrollmentType: string;
    academicYear: string;
    semester: "Winter" | "Summer";
    isActive: boolean;
  } | null>(null);
  // Keep the full list returned by the backend and derive a period-scoped view
  const [allSubjects, setAllSubjects] = useState<Subject[]>([]);
  const [subjects, setSubjects] = useState<Subject[]>([]);
  const [selectedSubject, setSelectedSubject] = useState<Subject | null>(null);
  const [studentGrades, setStudentGrades] = useState<StudentGrade[]>([]);
  const [isBulkEditing, setIsBulkEditing] = useState(false);
  
  // Modals
  const [showLoadingModal, setShowLoadingModal] = useState(false);
  const [showErrorModal, setShowErrorModal] = useState(false);
  const [showConfirmModal, setShowConfirmModal] = useState(false);
  const [modalMessage, setModalMessage] = useState("");
  const [modalType, setModalType] = useState<"error" | "warning" | "success">("success");
  const [confirmAction, setConfirmAction] = useState<(() => void) | null>(null);

  // Temporary state for editing
  const [editedGrades, setEditedGrades] = useState<Map<string, Partial<StudentGrade>>>(new Map());

  // Fetch periods on mount and pick a sensible default
  useEffect(() => {
    const fetchPeriods = async () => {
      try {
        // Use public periods endpoint (avoids admin-only 403s)
        const res = await fetch("http://localhost:8080/api/periods");
        if (!res.ok) throw new Error("Failed to load periods");
        const all: any[] = await res.json();
        // Map legacy Period -> UI period shape
        const mapped = (all || []).map((p: any) => ({
          periodId: p.periodId || p.period_id || p.id || null,
          name: p.name || `${p.academicYear} ${p.semester}`,
          enrollmentType: "subject",
          academicYear: p.academicYear || p.academic_year || "",
          semester: p.semester || "Winter",
          isActive: p.inProgress || p.in_progress || false,
        })).filter((x: any) => x.periodId != null);
        setPeriods(mapped);
        const initial = mapped.find((p: any) => p.isActive) || mapped[0] || null;
        setSelectedPeriod(initial);
      } catch (e) {
        console.warn("Could not load enrollment periods", e);
      }
    };

    fetchPeriods();
  }, []);

  // Fetch teacher subjects when user or selectedPeriod changes
  useEffect(() => {
    if (user?.teacherId) {
      fetchTeacherSubjects();
    }
  }, [user, selectedPeriod]);

  // When selectedPeriod or allSubjects change, filter subjects for the period's semester
  useEffect(() => {
    if (!selectedPeriod) {
      setSubjects(allSubjects);
      return;
    }

    const filtered = allSubjects.filter(s => {
      // If subject has no semester info, conservatively include it.
      if (!s.semester) return true;
      // Normalize comparison to be case-insensitive
      return String(s.semester).toLowerCase() === String(selectedPeriod.semester).toLowerCase();
    });

    setSubjects(filtered);

    // If the currently selected subject is not present in the filtered list, deselect it
    if (selectedSubject && !filtered.find(f => f.subjectId === selectedSubject.subjectId)) {
      setSelectedSubject(null);
      setStudentGrades([]);
    }
  }, [selectedPeriod, allSubjects]);

  // Refresh the student list when the selected period changes for the currently selected subject
  useEffect(() => {
    if (selectedSubject) {
      fetchStudentGrades(selectedSubject.subjectId);
    }
  }, [selectedPeriod]);

  const fetchTeacherSubjects = async () => {
    try {
      setShowLoadingModal(true);
      const token = localStorage.getItem("token");
      
      console.log("Fetching subjects for teacherId:", user?.teacherId);
      console.log("Token:", token ? "exists" : "missing");
      
      // Subjects may be scoped by semester/period; pass selected periodId so backend can filter
      const periodQuery = selectedPeriod ? `?periodId=${selectedPeriod.periodId}` : "";
      const response = await fetch(`http://localhost:8080/admin/teacher/dashboard/subjects/${user?.teacherId}${periodQuery}`, {
        headers: { Authorization: `Bearer ${token}` },
      });

      console.log("Response status:", response.status);
      
      if (!response.ok) {
        throw new Error("Nepodarilo sa načítať predmety");
      }

      const data = await response.json();
      console.log("Fetched subjects (raw):", data);
      // Map subjects to our UI shape, preserving semester/year if present
      const mapped: Subject[] = (data || []).map((s: any) => ({
        subjectId: s.subjectId ?? s.subject_id ?? s.id,
        name: s.name ?? s.title ?? "",
        code: s.code ?? s.subjectCode ?? "",
        credits: s.credits ?? s.ects ?? 0,
        evaluationType: s.evaluationType ?? s.evaluation_type ?? s.evaluation ?? "",
        zapocetPercent: s.zapocetPercent ?? s.zapocet_percent ?? s.zapocet_percent ?? "",
        examPercent: s.examPercent ?? s.exam_percent ?? s.exam_percent ?? "",
        studentCount: s.studentCount ?? s.count ?? 0,
        role: s.role ?? "",
        semester: s.semester ?? s.semester_name ?? s.semesterName ?? null,
        year: s.year ?? s.academicYear ?? null,
      }));

      setAllSubjects(mapped);
      setShowLoadingModal(false);
    } catch (error) {
      console.error("Error fetching subjects:", error);
      setModalType("error");
      setModalMessage("Chyba pri načítavaní predmetov");
      setShowErrorModal(true);
      setShowLoadingModal(false);
    }
  };

  const fetchStudentGrades = async (subjectId: string) => {
    try {
      setShowLoadingModal(true);
      const token = localStorage.getItem("token");
      
      const periodQuery = selectedPeriod ? `&periodId=${selectedPeriod.periodId}` : "";
      const response = await fetch(
        `http://localhost:8080/admin/teacher/dashboard/subject/${subjectId}/students?teacherId=${user?.teacherId}${periodQuery}`,
        {
          headers: { Authorization: `Bearer ${token}` },
        }
      );

      if (!response.ok) {
        throw new Error("Nepodarilo sa načítať študentov");
      }

      let data: any = await response.json();
      console.log("Fetched student grades (period fetch):", data);

      // Students list may be nested in `data.students` or returned as raw array
      let studentsArray: any[] = data?.students ?? data ?? [];

      // Do NOT fallback to unscoped student lists when a period is selected.
      // The backend now returns only enrollments for the requested period.
      if (selectedPeriod && (!studentsArray || studentsArray.length === 0)) {
        // Empty list is intentional: no students enrolled for this period
        setStudentGrades([]);
        setShowLoadingModal(false);
        return;
      }

      console.log("Selected subject evaluation type:", selectedSubject?.evaluationType);

      // Map backend student objects to UI StudentGrade shape
      const mapped: StudentGrade[] = (studentsArray || []).map((s: any) => {
        // Backend may return grade fields at top-level or under `grade` or snake_case names
        const gradeObj = s.grade ?? s.subjectGrade ?? {};

        const zapocetPoints = gradeObj.zapocetPoints ?? gradeObj.zapocet_points ?? gradeObj.zapocet ?? s.zapocetPoints ?? s.zapocet_points ?? null;
        const examPoints = gradeObj.examPoints ?? gradeObj.exam_points ?? gradeObj.skuska ?? s.examPoints ?? s.exam_points ?? s.skuska ?? null;
        const finalPoints = gradeObj.finalPoints ?? gradeObj.final_points ?? gradeObj.total ?? s.finalPoints ?? s.final_points ?? null;

        return {
          studentId: s.studentId ?? s.id ?? s.student_id ?? "",
          studentName: s.name ?? s.studentName ?? s.student_name ?? "",
          email: s.email ?? s.emailAddress ?? s.email_address ?? "",
          gradeId: gradeObj.gradeId ?? gradeObj.id ?? gradeObj.grade_id ?? null,
          zapocetPoints: zapocetPoints !== undefined ? zapocetPoints : null,
          examPoints: examPoints !== undefined ? examPoints : null,
          finalPoints: finalPoints !== undefined ? finalPoints : null,
          finalGrade: gradeObj.finalGrade ?? gradeObj.final_grade ?? s.finalGrade ?? null,
          zapocetDate: gradeObj.zapocetDate ?? gradeObj.zapocet_date ?? null,
          examDate: gradeObj.examDate ?? gradeObj.exam_date ?? null,
          finalGradeDate: gradeObj.finalGradeDate ?? gradeObj.final_grade_date ?? null,
          notes: gradeObj.notes ?? null,
        } as StudentGrade;
      });

      // No fallback merging: use the period-scoped mapped results directly.

      setStudentGrades(mapped);
      setShowLoadingModal(false);
    } catch (error) {
      console.error("Error fetching students:", error);
      setModalType("error");
      setModalMessage("Chyba pri načítavaní študentov a hodnotení");
      setShowErrorModal(true);
      setShowLoadingModal(false);
    }
  };

  const handleSubjectSelect = (subject: Subject) => {
    setSelectedSubject(subject);
    setIsBulkEditing(false);
    setEditedGrades(new Map());
    fetchStudentGrades(subject.subjectId);
  };

  const handleGradeChange = (studentId: string, field: "zapocetPoints" | "examPoints", value: number | null) => {
    const currentEdited = editedGrades.get(studentId) || {};
    const newEdited = new Map(editedGrades);
    newEdited.set(studentId, { ...currentEdited, [field]: value });
    setEditedGrades(newEdited);
  };

  const handleSubmit = () => {
    setModalMessage("Naozaj chcete uložiť všetky zmeny v hodnotení?");
    setConfirmAction(() => submitGrades);
    setShowConfirmModal(true);
  };

  const submitGrades = async () => {
    try {
      setShowConfirmModal(false);
      setShowLoadingModal(true);
      const token = localStorage.getItem("token");

      // Prepare grades array for bulk update
      const gradesToUpdate = Array.from(editedGrades.entries()).map(([studentId, grades]) => ({
        studentId,
        zapocetPoints: grades.zapocetPoints,
        examPoints: grades.examPoints,
      }));

      const response = await fetch(
        "http://localhost:8080/admin/teacher/dashboard/grade/bulk",
        {
          method: "POST",
          headers: {
            "Content-Type": "application/json",
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            subjectId: selectedSubject?.subjectId,
            teacherId: user?.teacherId,
            periodId: selectedPeriod?.periodId,
            grades: gradesToUpdate,
          }),
        }
      );

      if (!response.ok) {
        throw new Error("Nepodarilo sa uložiť hodnotenia");
      }

      console.log(response);

      // Refresh the grades
      await fetchStudentGrades(selectedSubject!.subjectId);
      setIsBulkEditing(false);
      setEditedGrades(new Map());
      
      setModalType("success");
      setModalMessage("✅ Hodnotenia boli úspešne uložené");
      setShowErrorModal(true);
      setShowLoadingModal(false);
    } catch (error) {
      console.error("Error saving grades:", error);
      setModalType("error");
      setModalMessage("Chyba pri ukladaní hodnotení");
      setShowErrorModal(true);
      setShowLoadingModal(false);
    }
  };

  const getDisplayValue = (student: StudentGrade, field: "zapocetPoints" | "examPoints"): string => {
    const edited = editedGrades.get(student.studentId);
    if (edited && edited[field] !== undefined) {
      const value = edited[field];
      return value === null ? "" : String(value);
    }
    const studentValue = student[field];
    return studentValue === null ? "" : String(studentValue);
  };

  const calculateLetterGrade = (points: number | null): string => {
    if (points === null || points === undefined) return "—";
    if (points >= 92) return "A";
    if (points >= 83) return "B";
    if (points >= 74) return "C";
    if (points >= 65) return "D";
    if (points >= 56) return "E";
    return "FX";
  };

  const calculateFinalGrade = (student: StudentGrade): { points: number | null, grade: string } => {
    // Get current values (edited or original)
    const edited = editedGrades.get(student.studentId);
    
    let zapocetPoints: number | null;
    let examPoints: number | null;
    
    if (edited) {
      zapocetPoints = edited.zapocetPoints !== undefined ? edited.zapocetPoints : student.zapocetPoints;
      examPoints = edited.examPoints !== undefined ? edited.examPoints : student.examPoints;
    } else {
      zapocetPoints = student.zapocetPoints;
      examPoints = student.examPoints;
    }

    // Calculate final points based on evaluation type
    if (selectedSubject?.evaluationType === "Zápočet + Skúška") {
      // Sum of both components
      if (zapocetPoints !== null && examPoints !== null) {
        const finalPoints = zapocetPoints + examPoints;
        return { points: finalPoints, grade: calculateLetterGrade(finalPoints) };
      }
      return { points: null, grade: "—" };
    } else if (selectedSubject?.evaluationType === "Klasifikovaný zápočet") {
      // Just zapocet is the final grade
      if (zapocetPoints !== null) {
        return { points: zapocetPoints, grade: calculateLetterGrade(zapocetPoints) };
      }
      return { points: null, grade: "—" };
    }
    
    return { points: null, grade: "—" };
  };

  const normalizeType = (s: any) => (typeof s === 'string' ? s.normalize('NFD').replace(/[\u0300-\u036f]/g, '') .toLowerCase() : '');

  const shouldShowZapocet = (evaluationType: string) => {
    const norm = normalizeType(evaluationType);
    const show = norm.includes('zapocet') || norm.includes('klasifikovan');
    console.log('shouldShowZapocet:', evaluationType, '=>', show, '(norm:', norm, ')');
    return show;
  };

  const shouldShowExam = (evaluationType: string) => {
    const norm = normalizeType(evaluationType);
    const show = norm.includes('skuska') || norm.includes('exam');
    console.log('shouldShowExam:', evaluationType, '=>', show, '(norm:', norm, ')');
    return show;
  };

  const formatPercent = (p?: string | null) => {
    if (!p) return "0%";
    const s = p.toString().trim();
    return s.endsWith("%") ? s : `${s}%`;
  };

  if (!user?.teacherId) {
    return (
      <div className={styles.container}>
        <h2>❌ Nemáte prístup k dashboard učiteľa</h2>
      </div>
    );
  }

  return (
    <div className={styles.container}>
      <h2>🎓 Dashboard učiteľa</h2>

      {/* Period selector (use page-level default from backend) */}
      <div style={{ marginBottom: 12, display: "flex", gap: 8, alignItems: "center" }}>
        <label style={{ marginRight: 8 }}>Obdobie:</label>
        <select
          value={selectedPeriod?.periodId || ""}
          onChange={(e) => {
            const p = periods.find((x) => x.periodId === e.target.value) || null;
            setSelectedPeriod(p);
          }}
        >
          {periods.length === 0 && <option value="">(Žiadne dostupné obdobia)</option>}
          {periods.map((p) => (
            <option key={p.periodId} value={p.periodId}>
              {p.academicYear} — {p.semester} {p.isActive ? "(aktívne)" : ""}
            </option>
          ))}
        </select>
      </div>

      {/* Výber predmetu */}
      <div className={styles.courseList}>
        {subjects.map(subject => (
          <div
            key={subject.subjectId}
            className={`${styles.courseCard} ${selectedSubject?.subjectId === subject.subjectId ? styles.active : ""}`}
            onClick={() => handleSubjectSelect(subject)}
          >
            <h3 className={styles.courseTitle}>{subject.name}</h3>
            <p><strong>Kód:</strong> {subject.code}</p>
            <p><strong>Typ hodnotenia:</strong> {subject.evaluationType}</p>
            <p><strong>Počet študentov:</strong> {subject.studentCount}</p>
            <p><strong>Vaša rola:</strong> {subject.role}</p>
          </div>
        ))}
      </div>

      {/* Detaily predmetu */}
      {selectedSubject && (
        <div className={styles.detailsSection}>
          <h3 className={styles.selectedTitle}>{selectedSubject!.name}</h3>
          <p><strong>Typ hodnotenia:</strong> {selectedSubject!.evaluationType}</p>
          {selectedSubject!.evaluationType === "Zápočet + Skúška" && (
            <p>
              <strong>Rozdelenie:</strong> Zápočet {formatPercent(selectedSubject!.zapocetPercent)}, 
              Skúška {formatPercent(selectedSubject!.examPercent)}
            </p>
          )}

          <div className={styles.actionBar}>
            {!isBulkEditing ? (
              <button
                className={styles.editBtn}
                onClick={() => setIsBulkEditing(true)}
              >
                ✏️ Upraviť všetky známky
              </button>
            ) : (
              <button className={styles.submitBtn} onClick={handleSubmit}>
                💾 Uložiť všetky hodnotenia
              </button>
            )}
          </div>

          <table className={styles.table}>
            <thead>
              <tr>
                <th>Študent</th>
                {shouldShowZapocet(selectedSubject!.evaluationType) && (
                  <th>
                    Zápočet<br />
                    <small>(body / známka)</small>
                  </th>
                )}
                {shouldShowExam(selectedSubject!.evaluationType) && (
                  <th>
                    Skúška<br />
                    <small>(body / známka)</small>
                  </th>
                )}
                <th>
                  Finálna známka<br />
                  <small>(body / známka)</small>
                </th>
              </tr>
            </thead>
            <tbody>
              {studentGrades.map(student => (
                <tr key={student.studentId}>
                  <td>
                    <div>
                      <strong>{student.studentName}</strong>
                      <br />
                      <small>{student.email}</small>
                    </div>
                  </td>
                  
                  {shouldShowZapocet(selectedSubject!.evaluationType) && (
                    <td>
                      {isBulkEditing ? (
                        <div className={styles.pointsInput}>
                          <input
                            type="number"
                            min="0"
                            max={selectedSubject!.evaluationType === "Zápočet + Skúška" 
                              ? parseInt(selectedSubject!.zapocetPercent) 
                              : 100}
                            className={styles.gradeInput}
                            value={getDisplayValue(student, "zapocetPoints")}
                            onChange={e => {
                              const value = e.target.value === "" ? null : parseInt(e.target.value);
                              handleGradeChange(student.studentId, "zapocetPoints", value);
                            }}
                            placeholder={`0-${selectedSubject!.evaluationType === "Zápočet + Skúška" 
                              ? selectedSubject!.zapocetPercent 
                              : "100"}`}
                          />
                          {selectedSubject!.evaluationType !== "Zápočet + Skúška" && (
                            <span className={styles.calculatedGrade}>
                              {getDisplayValue(student, "zapocetPoints") !== "" 
                                ? calculateLetterGrade(parseInt(getDisplayValue(student, "zapocetPoints")))
                                : "—"}
                            </span>
                          )}
                        </div>
                      ) : (
                        <span className={styles.gradeDisplay}>
                          {student.zapocetPoints !== null ? (
                            selectedSubject!.evaluationType === "Zápočet + Skúška" ? (
                              <strong>{student.zapocetPoints}</strong>
                            ) : (
                              <>
                                <strong>{student.zapocetPoints}</strong> / {calculateLetterGrade(student.zapocetPoints)}
                              </>
                            )
                          ) : "—"}
                        </span>
                      )}
                      {student.zapocetDate && !isBulkEditing && (
                        <div className={styles.dateInfo}>
                          <small>{new Date(student.zapocetDate).toLocaleDateString("sk-SK")}</small>
                        </div>
                      )}
                    </td>
                  )}

                  {shouldShowExam(selectedSubject!.evaluationType) && (
                    <td>
                      {isBulkEditing ? (
                        <div className={styles.pointsInput}>
                          <input
                            type="number"
                            min="0"
                            max={parseInt(selectedSubject!.examPercent)}
                            className={styles.gradeInput}
                            value={getDisplayValue(student, "examPoints")}
                            onChange={e => {
                              const value = e.target.value === "" ? null : parseInt(e.target.value);
                              handleGradeChange(student.studentId, "examPoints", value);
                            }}
                            placeholder={`0-${selectedSubject!.examPercent}`}
                          />
                        </div>
                      ) : (
                        <span className={styles.gradeDisplay}>
                          {student.examPoints !== null ? (
                            <strong>{student.examPoints}</strong>
                          ) : "—"}
                        </span>
                      )}
                      {student.examDate && !isBulkEditing && (
                        <div className={styles.dateInfo}>
                          <small>{new Date(student.examDate).toLocaleDateString("sk-SK")}</small>
                        </div>
                      )}
                    </td>
                  )}

                  <td>
                    {(() => {
                      const finalGrade = calculateFinalGrade(student);
                      return (
                        <span className={`${styles.gradeDisplay} ${styles.finalGrade}`}>
                          {finalGrade.points !== null ? (
                            <>
                              <strong>{finalGrade.points}</strong> / {finalGrade.grade}
                            </>
                          ) : "—"}
                        </span>
                      );
                    })()}
                    {student.finalGradeDate && (
                      <div className={styles.dateInfo}>
                        <small>{new Date(student.finalGradeDate).toLocaleDateString("sk-SK")}</small>
                      </div>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {studentGrades.length === 0 && (
            <div className={styles.noData}>
              <p>Žiadni študenti nie sú zapísaní na tento predmet.</p>
            </div>
          )}
        </div>
      )}

      {subjects.length === 0 && !showLoadingModal && (
        <div className={styles.noData}>
          <p>Nemáte priradené žiadne predmety.</p>
        </div>
      )}

      <LoadingModal isOpen={showLoadingModal} message="Načítavam..." />
      <ErrorModal 
        isOpen={showErrorModal} 
        message={modalMessage} 
        onClose={() => setShowErrorModal(false)} 
        type={modalType} 
      />
      <ConfirmModal 
        isOpen={showConfirmModal} 
        title="Potvrdenie"
        message={modalMessage} 
        onConfirm={confirmAction || (() => {})} 
        onCancel={() => setShowConfirmModal(false)} 
        type="warning"
      />
    </div>
  );
};
