// src/types/Program.ts
// ✅ Program (Study Program/Odbor) entity - maps to Program table

/**
 * Program entity - maps to Program table
 * Represents a study program (odbor)
 * References Faculty via faculty_id (ManyToOne)
 * References Teacher via leading_teacher_id (ManyToOne, optional)
 */
export interface Program {
  programId: string; // UUID
  faculty: ProgramFaculty; // ManyToOne relationship
  leadingTeacher?: ProgramTeacher | null; // ManyToOne relationship (optional)
  
  name: string;
  description?: string;
  studyType?: string; // Bc, Mgr, PhD
  durationYears: number;
  info?: string;
  
  // Relations (typically not included in basic responses to avoid circular refs)
  subjects?: ProgramSubject[];
  students?: ProgramStudent[];
}

// Minimal nested types to avoid circular dependencies
// Full types are in their respective files (User.ts, Faculty.ts, Subject.ts)

interface ProgramFaculty {
  facultyId: string;
  name: string;
  abbreviation?: string;
}

interface ProgramTeacher {
  teacherId: string;
  name: string;
  position?: string;
}

interface ProgramSubject {
  subjectId: string;
  name: string;
  credits: number;
  year: number;
  semester: string;
}

interface ProgramStudent {
  studentId: string;
  name: string;
}
