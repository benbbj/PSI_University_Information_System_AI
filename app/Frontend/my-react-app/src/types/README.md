# TypeScript Type System

## Overview

This directory contains TypeScript type definitions that match the backend Java/PostgreSQL database schema. Types are unified and consistent across all frontend components.

## Core Types

### User Types (`User.ts`)
- **User**: Base user entity (maps to `Users` table)
- **Student**: Student entity with relations to User, Faculty, and Program
- **Teacher**: Teacher entity with relations to User and Faculty

### Faculty Types (`Faculty.ts`)
- **Faculty**: Faculty/school entity with optional dean reference
- **Room**: Room entity (for future use)

### Program Types (`Program.ts`)
- **Program**: Study program (odbor) entity with relations to Faculty and Teacher
- Also exported as `Odbor` for backwards compatibility

### Subject Types (`Subject.ts`)
- **Subject**: Course/subject entity
- **Course**: Extended subject with UI-specific fields
- **ScheduleUnit**: Schedule entry for a course
- **GradeRecord**: Student grade for a course

## Field Naming Conventions

Types use **camelCase** field names matching the backend JSON serialization:

```typescript
// ✅ Correct
{
  userId: "uuid-string",
  studentId: "uuid-string",
  facultyId: "uuid-string",
  programId: "uuid-string"
}

// ❌ Avoid (old inconsistent naming)
{
  user_id: "...",
  student_id: "...",
  faculty_id: "..."
}
```

## IDs are UUIDs

All entity IDs are strings (UUIDs from backend):

```typescript
interface Student {
  studentId: string; // UUID, not number
  // ...
}
```

## Relationships

Types include nested objects for relationships:

```typescript
interface Student {
  user: User;              // OneToOne
  faculty: Faculty;        // ManyToOne
  program?: StudentProgram | null; // ManyToOne (optional)
}
```

To avoid circular dependencies, some nested types use minimal interfaces (e.g., `StudentProgram` instead of full `Program`).

## DTO Transformers (`dto.ts`)

Use normalizer functions when receiving backend data:

```typescript
import { normalizeStudent, normalizeTeacher } from './types/dto';

const response = await fetch('/admin/users/students');
const data = await response.json();
const students = data.map(normalizeStudent);
```

Normalizers handle:
- Field name variations (`id` vs `facultyId`)
- Missing/optional fields
- Type conversions

## Usage in Components

### Import from central index

```typescript
// ✅ Recommended
import type { Student, Teacher, Faculty, Program } from '@/types';

// ✅ Also works
import type { Student } from '@/types/User';
```

### Use with state

```typescript
const [students, setStudents] = useState<Student[]>([]);
const [faculty, setFaculty] = useState<Faculty | null>(null);
```

### Backwards Compatibility

Legacy type names are aliased:

```typescript
// Old code using Odbor still works
import type { Odbor } from '@/types';

// But prefer using Program in new code
import type { Program } from '@/types';
```

## Migration Guide

When updating old components:

1. Replace old type imports with unified types from `@/types`
2. Update field names to camelCase (e.g., `user_id` → `userId`)
3. Change numeric IDs to string UUIDs
4. Use normalizer functions when fetching from API
5. Remove any manual ID normalization code

### Example Migration

**Before:**
```typescript
const [teachers, setTeachers] = useState<Teacher[]>([]);

useEffect(() => {
  fetch('/admin/users/teachers')
    .then(r => r.json())
    .then(data => {
      const normalized = data.map((t: any) => ({
        ...t,
        teacher_id: t.teacher_id || t.teacherId || t.id || "",
        // manual normalization...
      }));
      setTeachers(normalized);
    });
}, []);
```

**After:**
```typescript
import type { Teacher } from '@/types';
import { normalizeTeacher } from '@/types/dto';

const [teachers, setTeachers] = useState<Teacher[]>([]);

useEffect(() => {
  fetch('/admin/users/teachers')
    .then(r => r.json())
    .then(data => setTeachers(data.map(normalizeTeacher)));
}, []);
```

## Backend Mapping

| Frontend Type | Backend Entity | Database Table |
|---------------|----------------|----------------|
| `User` | `User.java` | `Users` |
| `Student` | `Student.java` | `Students` |
| `Teacher` | `Teacher.java` | `Teachers` |
| `Faculty` | `Faculty.java` | `Faculty` |
| `Program` | `Program.java` | `Program` |
| `Subject` | `Subject.java` | `Subject` |

## JSON Response Examples

### Student from API
```json
{
  "studentId": "uuid-here",
  "user": {
    "userId": "uuid",
    "username": "jdoe",
    "email": "john@example.com",
    "role": "student"
  },
  "faculty": {
    "facultyId": "uuid",
    "name": "FIIT",
    "abbreviation": "FIIT"
  },
  "program": {
    "programId": "uuid",
    "name": "Informatika",
    "studyType": "Bc",
    "durationYears": 3
  },
  "name": "John Doe",
  "studentNumber": "123456"
}
```

## Notes

- All types are **immutable** (read-only where appropriate)
- Use **optional chaining** (`?.`) when accessing nested objects
- Always handle `null` for optional relations
- IDs are **never empty strings** in production data
