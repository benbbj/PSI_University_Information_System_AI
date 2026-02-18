
export interface Thesis {
  id: string | number;
  title: string;
  subtitle?: string;
  type: "Bakalárska práca" | "Diplomová práca";
  description: string;
  instructions: string;
  supervisor: string;
  supervisorId?: string;
  consultant?: string;
  consultantId?: string;
  opponent?: string;
  opponentId?: string;
  primaryLang: "SK" | "EN";
  secondaryLang: "SK" | "EN";
  department: string;
  createdDate?: string;
  assignedDate?: string;
  deadline?: string;
  status: "Available" | "Assigned" | "In Progress" | "Completed" | "Submitted" | "Defended" | "Cancelled";
  assignedStudent?: string;
  students?: Array<{
    studentId: string;
    studentName: string;
    role: string;
    isPrimary: boolean;
  }>;
  keywords?: string;
  abstract?: string;
  additionalInfo?: string;
  facultyId?: string;
  facultyName?: string;
  programId?: string;
  programName?: string;
}

export interface MyThesis {
  id?: string;
  title: string;
  subtitle?: string;
  type?: string;
  description: string;
  teacher: string;
  opponent?: string;
  consultant?: string;
  department?: string;
  languagePrimary?: string;
  languageSecondary?: string;
  keywords?: string[];
  instructions?: string;
  additionalInfo?: string;
  abstract?: string;
  originalityCheckDate?: string;
  originalityScore?: string;
  originalityLink?: string;
  status: "Assigned" | "In Progress" | "Completed";
  deadline?: string;
}

export interface ThesisTheme {
  title: string;
  description: string;
  teacher: string;
  field?: string;
  faculty?: string;
  credits?: number;
  requirements?: string[];
}
