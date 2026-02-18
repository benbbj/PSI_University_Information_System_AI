// src/types/Subject.ts
// ✅ Unified Subject/Course types matching backend database schema

import type { Program } from "./Program";
import type { Faculty } from "./Faculty";
import type { Teacher, Student } from "./User";

export type Semester = "Winter" | "Summer";
export type StudyType = "Bachelor" | "Ing." | "PhD" | "Bc" | "Mgr" | "";
export type EvaluationType =
  | "Zapocet + Skuska"
  | "Zápočet + Skúška"
  | "Klasifikovany zapocet"
  | "Klasifikovaný zápočet"
  | "Len zapocet"
  | "Len zápočet"
  | "Len skuska"
  | "Len skúška"
  | "";

/**
 * Subject entity - maps to Subject table
 * References Program via program_id (ManyToOne)
 * References Faculty via faculty_id (ManyToOne)
 */
export interface Subject {
  subjectId: string; // UUID
  program: Program; // ManyToOne relationship
  faculty: Faculty; // ManyToOne relationship
  
  name: string;
  credits: number;
  year: number;
  semester: Semester;
}

/**
 * Course - extended Subject with additional UI/schedule data
 * This is a UI-layer type that combines Subject with schedule/teaching info
 */
export interface Course extends Subject {
  id: string; // Alias for subjectId
  code?: string;
  selected?: boolean;
  
  // Teaching staff (not in DB entity, added by UI/API)
  veduci?: Teacher | null;
  lecturers?: Teacher[];
  tutors?: Teacher[];
  
  // Schedule & grouping
  scheduleUnits?: ScheduleUnit[];
  
  // Evaluation
  evaluationType?: EvaluationType;
  zapocetPercent?: string;
  examPercent?: string;
}

export interface StudentGroup {
  id: string;
  name: string;
  students: Student[];
}

/**
 * Legacy ScheduleUnit type - used in some UI components
 * @deprecated Use BackendScheduleUnit from backend API response instead
 */
export interface ScheduleUnit {
  id: string;
  course_id: string;
  day: "Monday" | "Tuesday" | "Wednesday" | "Thursday" | "Friday";
  start: string;
  end: string;
  location?: string;
  type?: "P" | "C" | "S"; // Prednaska, Cvicenie, Seminar
  lecturer?: string;
  groups?: StudentGroup[];
  selected?: boolean;
}

/**
 * BackendScheduleUnit - matches backend ScheduleUnit entity from database
 * Maps to schedule_unit table
 */
export interface BackendScheduleUnit {
  scheduleUnitId: string; // UUID
  subject: { 
    subjectId: string; 
    name: string;
  }; // ManyToOne relationship
  room: { 
    roomId: string; 
    name: string;
  } | null; // ManyToOne relationship (optional)
  teacher: { 
    teacherId: string; 
    name: string;
  }; // ManyToOne relationship
  startTime: string; // ISO timestamp
  endTime: string; // ISO timestamp
  dayOfWeek: string; // e.g., "Monday", "Tuesday", etc.
  type: string | null; // "P", "C", "S"
  notes: string | null;
}

export interface GradeRecord {
  id: string;
  student: Student;
  course: Course;
  scheduleUnit?: ScheduleUnit;
  
  // Grading details
  zapocet: number;
  zapocetMax?: number;
  skuska: number;
  skuskaMax?: number;
  total?: number;
  grade?: string;
  
  credits?: number;
  year: string;
  semester: Semester;
  dateRecorded?: string;
}

export interface StudyRecord {
  year: number;
  confirmed: boolean;
}

// Legacy type alias for backwards compatibility
// TODO: Update all components to use Program instead
export type Odbor = Program;