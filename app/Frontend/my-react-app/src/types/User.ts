// src/types/User.ts
// ✅ Unified types matching backend database schema

import type { Faculty } from "./Faculty";

/**
 * Base User entity - maps to Users table
 * All users (students, teachers, admins) have these fields
 */
export interface User {
  userId: string; // UUID
  username: string;
  email: string;
  role: "student" | "teacher" | "admin";
  createdAt: string; // ISO datetime
  lastLogin?: string; // ISO datetime
  isActive: boolean;
  sessionToken?: string;
  sessionExpiresAt?: string;
  sessionIpAddress?: string;
  sessionUserAgent?: string;
  permissions?: string[];
  twoFactorEnabled?: boolean;
  lastPasswordChange?: string;
}

/**
 * Student entity - maps to Students table
 * References User via user_id (OneToOne)
 * References Faculty via faculty_id (ManyToOne)
 * References Program via program_id (ManyToOne, optional)
 */
export interface Student {
  studentId: string; // UUID
  user: User; // OneToOne relationship
  faculty: Faculty; // ManyToOne relationship
  program?: StudentProgram | null; // ManyToOne relationship (optional)
  
  // Student-specific fields
  name: string;
  chipCard?: string;
  studentNumber?: string;
  studyNumber?: string;
  birthDate?: string; // ISO date
  birthPlace?: string;
  personalId?: string;
  idCard?: string;
  passport?: string;
  nationality?: string;
  maritalStatus?: string;
  healthStatus?: string;
  permanentAddress?: string;
  postalAddress?: string;
  phone?: string;
  
  // Bank info
  bankAccount?: string;
  bankIban?: string;
  
  // Consent
  consentData?: string;
  consentOffers?: string;
  
  // Variable symbols
  variableSymbolHousing?: string;
  variableSymbolStudy?: string[];
  variableSymbolOther?: string[];
}

/**
 * Teacher entity - maps to Teachers table
 * References User via user_id (OneToOne)
 * References Faculty via faculty_id (ManyToOne)
 */
export interface Teacher {
  teacherId: string; // UUID
  user: User; // OneToOne relationship
  faculty: Faculty; // ManyToOne relationship
  
  // Teacher-specific fields
  name: string;
  position?: string;
  office?: string;
  consultation?: string;
  phone?: string;
  birthDate?: string; // ISO date
  nationality?: string;
  consentData?: string;
  consentOffers?: string;
}

/**
 * Minimal Program type for Student relation
 * To avoid circular dependencies with Program.ts
 */
interface StudentProgram {
  programId: string;
  name: string;
  studyType?: string;
  durationYears: number;
}
