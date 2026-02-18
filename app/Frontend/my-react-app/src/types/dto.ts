// src/types/dto.ts
// ✅ Data Transfer Object (DTO) types and transformers
// These help transform between backend JSON responses and frontend types

import type { Student, Teacher, User } from "./User";
import type { Faculty } from "./Faculty";
import type { Program } from "./Program";

/**
 * Backend DTOs - what the API actually returns
 * These match the JSON serialization from Spring Boot
 */

export interface UserDTO {
  userId: string;
  username: string;
  email: string;
  role: string;
  createdAt: string;
  lastLogin?: string;
  isActive: boolean;
  sessionToken?: string;
  sessionExpiresAt?: string;
  sessionIpAddress?: string;
  sessionUserAgent?: string;
  permissions?: string[];
  twoFactorEnabled?: boolean;
  lastPasswordChange?: string;
}

export interface StudentDTO {
  studentId: string;
  user?: UserDTO;
  faculty?: FacultyDTO;
  program?: ProgramDTO;
  name: string;
  chipCard?: string;
  studentNumber?: string;
  studyNumber?: string;
  birthDate?: string;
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
  bankAccount?: string;
  bankIban?: string;
  consentData?: string;
  consentOffers?: string;
  variableSymbolHousing?: string;
  variableSymbolStudy?: string[];
  variableSymbolOther?: string[];
}

export interface TeacherDTO {
  teacherId: string;
  user?: UserDTO;
  faculty?: FacultyDTO;
  name: string;
  position?: string;
  office?: string;
  consultation?: string;
  phone?: string;
  birthDate?: string;
  nationality?: string;
  consentData?: string;
  consentOffers?: string;
}

export interface FacultyDTO {
  facultyId?: string; // Backend getter is getFacultyId() but field is 'id'
  id?: string; // Some endpoints return 'id' instead
  name: string;
  abbreviation?: string;
  description?: string;
  dekan?: TeacherDTO;
  createdAt?: string;
  updatedAt?: string;
}

export interface ProgramDTO {
  programId: string;
  faculty?: FacultyDTO;
  leadingTeacher?: TeacherDTO;
  name: string;
  description?: string;
  studyType?: string;
  durationYears: number;
  info?: string;
}

/**
 * Normalizers - convert backend DTOs to frontend types
 * These handle field name differences and missing data
 */

export function normalizeFaculty(dto: FacultyDTO): Faculty {
  return {
    facultyId: dto.facultyId || dto.id || "",
    name: dto.name,
    abbreviation: dto.abbreviation,
    description: dto.description,
    dekan: dto.dekan ? normalizeTeacher(dto.dekan) : null,
    createdAt: dto.createdAt,
    updatedAt: dto.updatedAt,
  };
}

export function normalizeUser(dto: UserDTO): User {
  return {
    userId: dto.userId,
    username: dto.username,
    email: dto.email,
    role: dto.role as "student" | "teacher" | "admin",
    createdAt: dto.createdAt,
    lastLogin: dto.lastLogin,
    isActive: dto.isActive,
    sessionToken: dto.sessionToken,
    sessionExpiresAt: dto.sessionExpiresAt,
    sessionIpAddress: dto.sessionIpAddress,
    sessionUserAgent: dto.sessionUserAgent,
    permissions: dto.permissions,
    twoFactorEnabled: dto.twoFactorEnabled,
    lastPasswordChange: dto.lastPasswordChange,
  };
}

export function normalizeStudent(dto: StudentDTO): Student {
  return {
    studentId: dto.studentId,
    user: dto.user ? normalizeUser(dto.user) : ({} as User),
    faculty: dto.faculty ? normalizeFaculty(dto.faculty) : ({} as Faculty),
    program: dto.program ? normalizeProgram(dto.program) : null,
    name: dto.name,
    chipCard: dto.chipCard,
    studentNumber: dto.studentNumber,
    studyNumber: dto.studyNumber,
    birthDate: dto.birthDate,
    birthPlace: dto.birthPlace,
    personalId: dto.personalId,
    idCard: dto.idCard,
    passport: dto.passport,
    nationality: dto.nationality,
    maritalStatus: dto.maritalStatus,
    healthStatus: dto.healthStatus,
    permanentAddress: dto.permanentAddress,
    postalAddress: dto.postalAddress,
    phone: dto.phone,
    bankAccount: dto.bankAccount,
    bankIban: dto.bankIban,
    consentData: dto.consentData,
    consentOffers: dto.consentOffers,
    variableSymbolHousing: dto.variableSymbolHousing,
    variableSymbolStudy: dto.variableSymbolStudy,
    variableSymbolOther: dto.variableSymbolOther,
  };
}

export function normalizeTeacher(dto: TeacherDTO): Teacher {
  return {
    teacherId: dto.teacherId,
    user: dto.user ? normalizeUser(dto.user) : ({} as User),
    faculty: dto.faculty ? normalizeFaculty(dto.faculty) : ({} as Faculty),
    name: dto.name,
    position: dto.position,
    office: dto.office,
    consultation: dto.consultation,
    phone: dto.phone,
    birthDate: dto.birthDate,
    nationality: dto.nationality,
    consentData: dto.consentData,
    consentOffers: dto.consentOffers,
  };
}

export function normalizeProgram(dto: ProgramDTO): Program {
  return {
    programId: dto.programId,
    faculty: dto.faculty ? normalizeFaculty(dto.faculty) : ({} as Faculty),
    leadingTeacher: dto.leadingTeacher ? normalizeTeacher(dto.leadingTeacher) : null,
    name: dto.name,
    description: dto.description,
    studyType: dto.studyType,
    durationYears: dto.durationYears,
    info: dto.info,
  };
}
