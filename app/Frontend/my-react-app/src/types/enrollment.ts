export interface EnrollmentPeriod {
  periodId: string;
  enrollmentType?: string;
  name?: string;
  academicYear?: string;
  semester?: "Winter" | "Summer" | string;
  yearOfStudy?: number | null;
  program?: { programId: string; name: string } | null;
  startDate?: string;
  endDate?: string;
  isActive?: boolean;
  inProgress?: boolean;
}

export interface StudentInfo {
  studentId?: string;
  programId?: string | null;
  currentYearOfStudy?: number | null;
  facultyId?: string | null;
}

export interface Student {
  currentYearOfStudy: number;
  currentSemester: string;
}

export interface YearConfirmation {
  enrollmentId: string;
  academicYear: string;
  targetYearOfStudy: number;
  targetSemester: string;
  status: string;
  confirmedAt: string;
  notes: string | null;
}

export interface Subject {
  subjectId: string;
  name: string;
  code: string;
  credits: number;
  year: number;
  semester: string;
  program: string;
  enrolledCount: number;
  isEnrolled?: boolean;
}

export interface ScheduleUnit {
  scheduleUnitId: string;
  subjectId: string;
  subjectName: string;
  subjectCode: string;
  type: string;
  dayOfWeek: string;
  startTime: string;
  endTime: string;
  teacherName: string;
  roomName: string;
  isEnrolled?: boolean;
}
