
export interface FinalExamTerm {
  id: number;
  subject: string;
  teacher: string;
  date: string;
  time: string;
  duration: string;
  room: string;
  capacity: number;
  enrolled: number;
  additionalInfo?: string;
  enrolledStudents?: string[];
}
