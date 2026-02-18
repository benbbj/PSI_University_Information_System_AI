// src/types/index.ts
// ✅ Central export for all unified types

// Core entities
export type { User, Student, Teacher } from "./User";
export type { Faculty, Room } from "./Faculty";
export type { Program } from "./Program";
export type {
  Subject,
  Course,
  ScheduleUnit,
  BackendScheduleUnit,
  StudentGroup,
  GradeRecord,
  StudyRecord,
  Semester,
  StudyType,
  EvaluationType,
} from "./Subject";

// Legacy aliases for backwards compatibility
export type { Odbor } from "./Faculty";

// Other types
export type { Thesis } from "./Thesis";
export type { FinalExamTerm } from "./Term";
export type { Invoice } from "./Finance";
