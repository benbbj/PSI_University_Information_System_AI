// src/types/Faculty.ts
// ✅ Unified Faculty type matching backend database schema

import type { Teacher } from "./User";

/**
 * Faculty entity - maps to Faculty table
 * References Teacher via dekan_id (ManyToOne, optional)
 */
export interface Faculty {
  facultyId: string; // UUID (backend calls it 'id' but getter is getFacultyId)
  name: string;
  abbreviation?: string;
  description?: string;
  dekan?: Teacher | null; // ManyToOne relationship (optional dean)
  createdAt?: string; // ISO datetime
  updatedAt?: string; // ISO datetime
}

/**
 * Room entity - maps to Room table in backend
 * References Faculty via faculty_id (ManyToOne)
 */
export interface Room {
  roomId: string; // UUID
  name: string;
  capacity: number;
  isFree: boolean;
  faculty?: Faculty | null; // ManyToOne relationship
}

// Legacy alias for backwards compatibility
// TODO: Update all components to use Program instead of Odbor
export type Odbor = import("./Program").Program;
