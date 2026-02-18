-- =======================================
-- EXTENSIONS
-- =======================================
CREATE EXTENSION IF NOT EXISTS "pgcrypto";

-- Drop all app tables (CASCADE will clean dependencies). Period dropped last intentionally.
DROP TABLE IF EXISTS PaymentTransaction CASCADE;
DROP TABLE IF EXISTS StudentCharge CASCADE;
DROP TABLE IF EXISTS FeeType CASCADE;
DROP TABLE IF EXISTS AccommodationAssignment CASCADE;
DROP TABLE IF EXISTS AccommodationRequest CASCADE;
DROP TABLE IF EXISTS AccommodationUnit CASCADE;
DROP TABLE IF EXISTS Accommodation CASCADE;
DROP TABLE IF EXISTS ScheduleUnitEnrollment CASCADE;
DROP TABLE IF EXISTS SubjectEnrollmentRequest CASCADE;
DROP TABLE IF EXISTS FinalExamTermEnrollment CASCADE;
DROP TABLE IF EXISTS FinalExamTerm CASCADE;
DROP TABLE IF EXISTS ScheduleEnrollment CASCADE;
DROP TABLE IF EXISTS SubjectGrade CASCADE;
DROP TABLE IF EXISTS SubjectStudent CASCADE;
DROP TABLE IF EXISTS SubjectTeacher CASCADE;
DROP TABLE IF EXISTS ScheduleUnitStudentGroup CASCADE;
DROP TABLE IF EXISTS ScheduleUnitStudent CASCADE;
DROP TABLE IF EXISTS ScheduleUnit CASCADE;
DROP TABLE IF EXISTS YearEnrollment CASCADE;
DROP TABLE IF EXISTS StudentGroupMembership CASCADE;
DROP TABLE IF EXISTS StudentGroup CASCADE;
DROP TABLE IF EXISTS ThesisStudent CASCADE;
DROP TABLE IF EXISTS Thesis CASCADE;
DROP TABLE IF EXISTS Subject CASCADE;
DROP TABLE IF EXISTS Students CASCADE;
DROP TABLE IF EXISTS Teachers CASCADE;
DROP TABLE IF EXISTS Room CASCADE;
DROP TABLE IF EXISTS Program CASCADE;
DROP TABLE IF EXISTS Faculty CASCADE;
DROP TABLE IF EXISTS Users CASCADE;
DROP TABLE IF EXISTS Actuality CASCADE;
DROP TABLE IF EXISTS SystemUpdate CASCADE;
-- Drop enrollment periods last (many objects reference it)
DROP TABLE IF EXISTS Period CASCADE;

-- =======================================
-- PERIOD (academic year + semester)
-- Created early so dependent tables can reference it safely
-- =======================================
CREATE TABLE IF NOT EXISTS Period (
    period_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    academic_year VARCHAR(20) NOT NULL,
    semester VARCHAR(10) CHECK (semester IN ('Winter', 'Summer')) NOT NULL,
    in_progress BOOLEAN DEFAULT FALSE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);


-- =======================================
-- USERS
-- =======================================
CREATE TABLE Users (
    user_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    username VARCHAR(100) UNIQUE NOT NULL,
    password VARCHAR(255) NOT NULL,
    email VARCHAR(255) UNIQUE NOT NULL,
    role VARCHAR(20) CHECK (role IN ('student', 'teacher', 'admin')) NOT NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    last_login TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE,
    session_token TEXT,
    session_expires_at TIMESTAMP,
    session_ip_address TEXT,
    session_user_agent TEXT,
    permissions TEXT[],
    two_factor_enabled BOOLEAN DEFAULT FALSE,
    last_password_change TIMESTAMP
);

-- =======================================
-- FACULTY
-- =======================================
CREATE TABLE Faculty (
    faculty_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    abbreviation VARCHAR(10),
    description TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =======================================
-- TEACHERS
-- =======================================
CREATE TABLE Teachers (
    teacher_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES Users(user_id) ON DELETE CASCADE,
    faculty_id UUID NOT NULL REFERENCES Faculty(faculty_id) ON DELETE CASCADE,

    name VARCHAR(255),
    position VARCHAR(255),
    office VARCHAR(255),
    consultation TEXT,
    phone VARCHAR(30),
    birth_date DATE,
    nationality VARCHAR(100),
    consent_data TEXT,
    consent_offers TEXT
);

-- ✅ Add dean (dekan_id) reference
ALTER TABLE Faculty
ADD COLUMN dekan_id UUID REFERENCES Teachers(teacher_id) ON DELETE SET NULL;

-- =======================================
-- ROOM
-- =======================================
CREATE TABLE Room (
    room_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    faculty_id UUID NOT NULL REFERENCES Faculty(faculty_id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL,
    capacity INT,
    is_free BOOLEAN DEFAULT TRUE
);

-- =======================================
-- PROGRAM (ODBOR)
-- =======================================
CREATE TABLE Program (
    program_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    faculty_id UUID NOT NULL REFERENCES Faculty(faculty_id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    description TEXT,
    study_type VARCHAR(50) CHECK (study_type IN ('Bc', 'Mgr', 'PhD')) DEFAULT 'Bc',
    duration_years INT NOT NULL DEFAULT 3,
    leading_teacher_id UUID REFERENCES Teachers(teacher_id) ON DELETE SET NULL,
    info TEXT
);

-- =======================================
-- STUDENTS
-- =======================================
CREATE TABLE Students (
    student_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    user_id UUID UNIQUE NOT NULL REFERENCES Users(user_id) ON DELETE CASCADE,
    faculty_id UUID NOT NULL REFERENCES Faculty(faculty_id) ON DELETE CASCADE,
    program_id UUID NOT NULL REFERENCES Program(program_id) ON DELETE CASCADE,

    name VARCHAR(255),
    chip_card VARCHAR(100),
    student_number VARCHAR(50),
    study_number VARCHAR(50),
    birth_date DATE,
    birth_place VARCHAR(255),
    personal_id VARCHAR(50),
    id_card VARCHAR(50),
    passport VARCHAR(50),
    nationality VARCHAR(100),
    marital_status VARCHAR(50),
    health_status VARCHAR(100),
    permanent_address TEXT,

    current_year_of_study INT DEFAULT 1 CHECK (current_year_of_study BETWEEN 1 AND 10),
    current_semester VARCHAR(10) CHECK (current_semester IN ('Winter', 'Summer')) DEFAULT 'Winter',

    postal_address TEXT,
    phone VARCHAR(30),
    bank_account VARCHAR(50),
    bank_iban VARCHAR(34),
    consent_data TEXT,
    consent_offers TEXT,
    variable_symbol_housing VARCHAR(50),
    variable_symbol_study TEXT[],
    variable_symbol_other TEXT[]
);

-- =======================================
-- STUDENT GROUPS (for organizing students into smaller groups)
-- Groups are program-based, not subject-specific!
-- Students in same group attend schedule units together across all subjects
-- =======================================
CREATE TABLE StudentGroup (
    group_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id UUID NOT NULL REFERENCES Program(program_id) ON DELETE CASCADE,
    name VARCHAR(100) NOT NULL, -- e.g., "INF-Year1-GroupA", "INF-Year1-GroupB"
    year_of_study INT NOT NULL CHECK (year_of_study BETWEEN 1 AND 10),
    max_capacity INT DEFAULT 20 CHECK (max_capacity > 0),
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    UNIQUE(program_id, name)
);

CREATE TABLE StudentGroupMembership (
    group_id UUID NOT NULL REFERENCES StudentGroup(group_id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES Students(student_id) ON DELETE CASCADE,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    PRIMARY KEY (group_id, student_id)
);

-- =======================================
-- SUBJECT (COURSE)
-- =======================================
CREATE TABLE Subject (
    subject_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    program_id UUID NOT NULL REFERENCES Program(program_id) ON DELETE CASCADE,
    faculty_id UUID NOT NULL REFERENCES Faculty(faculty_id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    code VARCHAR(50),
    credits INT NOT NULL DEFAULT 5,
    year INT NOT NULL,
    semester VARCHAR(10) CHECK (semester IN ('Winter', 'Summer')),
    evaluation_type VARCHAR(100),
    zapocet_percent VARCHAR(10),
    exam_percent VARCHAR(10)
);

-- =======================================
-- SUBJECT ↔ TEACHER RELATIONS
-- =======================================
CREATE TABLE SubjectTeacher (
    subject_id UUID NOT NULL REFERENCES Subject(subject_id) ON DELETE CASCADE,
    teacher_id UUID NOT NULL REFERENCES Teachers(teacher_id) ON DELETE CASCADE,
    role VARCHAR(50) CHECK (role IN ('leader', 'lecturer', 'tutor')) NOT NULL,
    -- Make teacher-subject assignment period-aware
    period_id UUID REFERENCES Period(period_id) ON DELETE SET NULL,
    PRIMARY KEY (subject_id, teacher_id, period_id)
);

-- =======================================
-- SUBJECT ↔ STUDENT RELATIONS
-- =======================================
CREATE TABLE SubjectStudent (
    subject_id UUID NOT NULL REFERENCES Subject(subject_id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES Students(student_id) ON DELETE CASCADE,
    -- Link the student-subject enrollment to a specific enrollment period (year/semester)
    period_id UUID NOT NULL REFERENCES Period(period_id) ON DELETE CASCADE,
    -- Admin approval metadata
    approved_by UUID,
    approved_at TIMESTAMP,
    -- One enrollment per subject+student+period
    PRIMARY KEY (subject_id, student_id, period_id)
);

-- Index to quickly find subjects enrolled by a student for a given period
CREATE INDEX idx_subjectstudent_student_period ON SubjectStudent(student_id, period_id DESC);

-- Backwards-compatibility: add approval columns/indexes if missing
ALTER TABLE SubjectStudent ADD COLUMN IF NOT EXISTS approved_by UUID;
ALTER TABLE SubjectStudent ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP;
CREATE INDEX IF NOT EXISTS idx_subjectstudent_approved_by ON SubjectStudent (approved_by);
CREATE INDEX IF NOT EXISTS idx_subjectstudent_approved_at ON SubjectStudent (approved_at);


-- =======================================
-- SCHEDULE UNIT
-- =======================================
CREATE TABLE ScheduleUnit (
    schedule_unit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES Subject(subject_id) ON DELETE CASCADE,
    -- Link schedule unit to canonical academic period
    period_id UUID REFERENCES Period(period_id) ON DELETE SET NULL,
    room_id UUID REFERENCES Room(room_id) ON DELETE SET NULL,
    teacher_id UUID NOT NULL REFERENCES Teachers(teacher_id) ON DELETE CASCADE,
    start_time TIMESTAMP NOT NULL,
    end_time TIMESTAMP NOT NULL,
    day_of_week VARCHAR(15) CHECK (day_of_week IN
        ('Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday', 'Sunday')),
    type VARCHAR(50),
    notes TEXT
);

-- Link schedule units to student groups (many-to-many)
CREATE TABLE ScheduleUnitStudentGroup (
    schedule_unit_id UUID NOT NULL REFERENCES ScheduleUnit(schedule_unit_id) ON DELETE CASCADE,
    group_id UUID NOT NULL REFERENCES StudentGroup(group_id) ON DELETE CASCADE,
    PRIMARY KEY (schedule_unit_id, group_id)
);

-- Keep individual student assignments for backwards compatibility or special cases
CREATE TABLE ScheduleUnitStudent (
    schedule_unit_id UUID NOT NULL REFERENCES ScheduleUnit(schedule_unit_id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES Students(student_id) ON DELETE CASCADE,
    PRIMARY KEY (schedule_unit_id, student_id)
);


-- =======================================
-- =======================================
-- THESIS (ZÁVEREČNÉ PRÁCE)
-- =======================================
CREATE TABLE Thesis (
    thesis_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(500) NOT NULL,
    subtitle VARCHAR(500),
    type VARCHAR(50) CHECK (type IN ('Bakalárska práca', 'Diplomová práca')) NOT NULL,
    description TEXT NOT NULL,
    instructions TEXT,
    keywords TEXT,
    abstract TEXT,
    
    -- Teachers
    supervisor_id UUID NOT NULL REFERENCES Teachers(teacher_id) ON DELETE CASCADE,
    consultant_id UUID REFERENCES Teachers(teacher_id) ON DELETE SET NULL,
    opponent_id UUID REFERENCES Teachers(teacher_id) ON DELETE SET NULL,
    
    -- Academic info
    faculty_id UUID NOT NULL REFERENCES Faculty(faculty_id) ON DELETE CASCADE,
    program_id UUID REFERENCES Program(program_id) ON DELETE SET NULL,
    department VARCHAR(255),
    
    -- Languages
    primary_lang VARCHAR(2) CHECK (primary_lang IN ('SK', 'EN')) DEFAULT 'SK',
    secondary_lang VARCHAR(2) CHECK (secondary_lang IN ('SK', 'EN')) DEFAULT 'EN',
    
    -- Status and dates
    status VARCHAR(20) CHECK (status IN ('Available', 'Assigned', 'In Progress', 'Submitted', 'Defended', 'Completed', 'Cancelled')) DEFAULT 'Available',
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    assigned_at TIMESTAMP,
    submission_date TIMESTAMP,
    defense_date DATE,
    deadline DATE,
    
    -- Originality check
    originality_check_date DATE,
    originality_score DECIMAL(5,2),
    originality_link TEXT,
    
    -- Additional
    additional_info TEXT,
    file_path TEXT,
    grade VARCHAR(2)
    ,
    period_id UUID REFERENCES Period(period_id) ON DELETE SET NULL
);

-- =======================================
-- THESIS_STUDENT (M:N relationship)
-- Multiple students can work on one thesis (group projects)
-- One student can potentially work on multiple theses (rare but possible)
-- =======================================
CREATE TABLE ThesisStudent (
    thesis_student_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    thesis_id UUID NOT NULL REFERENCES Thesis(thesis_id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES Students(student_id) ON DELETE CASCADE,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    role VARCHAR(50) DEFAULT 'Author', -- 'Author', 'Co-Author'
    is_primary BOOLEAN DEFAULT TRUE,
    UNIQUE(thesis_id, student_id)
);

-- =======================================
-- FINAL EXAM TERMS (TERMÍNY SKÚŠOK)
-- Teacher creates exam terms for a subject
-- =======================================
CREATE TABLE FinalExamTerm (
    term_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES Subject(subject_id) ON DELETE CASCADE,
    teacher_id UUID NOT NULL REFERENCES Teachers(teacher_id) ON DELETE CASCADE,
    period_id UUID REFERENCES Period(period_id) ON DELETE SET NULL,
    room_id UUID REFERENCES Room(room_id) ON DELETE SET NULL,
    exam_date DATE NOT NULL,
    start_time TIME NOT NULL,
    end_time TIME NOT NULL,
    capacity INT NOT NULL CHECK (capacity > 0),
    additional_info TEXT,
    is_active BOOLEAN DEFAULT TRUE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

-- =======================================
-- FINAL EXAM TERM ENROLLMENT (PRIHLÁSENIE NA TERMÍN)
-- Students enroll for specific exam terms
-- =======================================
CREATE TABLE FinalExamTermEnrollment (
    enrollment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    term_id UUID NOT NULL REFERENCES FinalExamTerm(term_id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES Students(student_id) ON DELETE CASCADE,
    enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) CHECK (status IN ('enrolled', 'cancelled', 'completed')) DEFAULT 'enrolled',
    UNIQUE(term_id, student_id)
);

-- =======================================
-- GRADES (ZNÁMKY PRE PREDMET)
-- Stores all grades for a student in a subject
-- =======================================
CREATE TABLE SubjectGrade (
    grade_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    subject_id UUID NOT NULL REFERENCES Subject(subject_id) ON DELETE CASCADE,
    student_id UUID NOT NULL REFERENCES Students(student_id) ON DELETE CASCADE,
    teacher_id UUID NOT NULL REFERENCES Teachers(teacher_id) ON DELETE CASCADE,
    -- Link grade to enrollment period / academic term
    -- NOTE: made nullable to keep compatibility with existing DB dumps that may lack period info.
    -- Populate missing period_id values later with a migration or manual update.
    period_id UUID REFERENCES Period(period_id) ON DELETE SET NULL,
    
    -- Points (numeric grades)
    zapocet_points INTEGER CHECK (zapocet_points >= 0 AND zapocet_points <= 100),  -- Points from credit (0-100)
    zapocet_date DATE,
    
    exam_points INTEGER CHECK (exam_points >= 0 AND exam_points <= 100),           -- Points from exam (0-100)
    exam_date DATE,
    exam_term_id UUID REFERENCES FinalExamTerm(term_id) ON DELETE SET NULL,
    
    final_points INTEGER CHECK (final_points >= 0 AND final_points <= 100),        -- Total points (0-100)
    final_grade VARCHAR(5),                                                         -- Final letter grade: A, B, C, D, E, FX
    final_grade_date DATE,
    
    -- Metadata
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    
    -- Only one grade record per student per subject per period (allows grade history across periods)
    UNIQUE(subject_id, student_id, period_id)
);

-- Index to quickly fetch grades for a student ordered by period
CREATE INDEX idx_subjectgrade_student_period ON SubjectGrade(student_id, period_id DESC);

-- =======================================
-- ACTUALITY (AKTUALITY)
-- =======================================
CREATE TABLE Actuality (
    actuality_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    title VARCHAR(255) NOT NULL,
    content TEXT NOT NULL,
    target VARCHAR(20) CHECK (target IN ('student', 'teacher', 'both')) NOT NULL,
    date_published DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_active BOOLEAN DEFAULT TRUE
);

-- =======================================
-- SYSTEM UPDATE (AKTUALIZÁCIE SYSTÉMU)
-- =======================================
CREATE TABLE SystemUpdate (
    update_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    version VARCHAR(50) NOT NULL,
    description TEXT NOT NULL,
    date_released DATE NOT NULL DEFAULT CURRENT_DATE,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    is_visible BOOLEAN DEFAULT TRUE
);

-- =======================================
-- PERIOD (academic year + semester)
-- Represents an academic period such as "2025/2026 - Winter". This is the
-- single canonical period entity. It holds the `in_progress` flag to indicate
-- which academic period is the live/current one.
-- =======================================
-- (Period table created earlier in this file to satisfy FK dependencies)

-- =======================================
-- ENROLLMENT (was previously modeled as EnrollmentPeriod)
-- Represents an enrollment window tied to a `Period` and scoped by type
-- (subject / schedule_unit / year). `is_active` controls whether actions
-- are allowed during the window. `Period.in_progress` indicates the current
-- academic period (single source of truth for period state).
-- =======================================
CREATE TABLE Enrollment (
    enrollment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    period_id UUID NOT NULL REFERENCES Period(period_id) ON DELETE CASCADE,
    name VARCHAR(255) NOT NULL,
    enrollment_type VARCHAR(50) CHECK (enrollment_type IN ('subject', 'schedule_unit', 'year')) NOT NULL,
    year_of_study INT CHECK (year_of_study BETWEEN 1 AND 10), -- NULL means all years
    program_id UUID REFERENCES Program(program_id) ON DELETE CASCADE, -- NULL means all programs
    faculty_id UUID REFERENCES Faculty(faculty_id) ON DELETE CASCADE, -- NULL means all faculties
    start_date TIMESTAMP NOT NULL,
    end_date TIMESTAMP NOT NULL,
    is_active BOOLEAN DEFAULT TRUE,
    created_by UUID REFERENCES Users(user_id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    updated_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    CONSTRAINT valid_enrollment_range CHECK (end_date > start_date)
);

-- Ensure at most one active enrollment of the same type per period
CREATE UNIQUE INDEX IF NOT EXISTS ux_enrollment_active_per_period_type ON Enrollment(period_id, enrollment_type) WHERE is_active = TRUE;

-- =======================================
-- SAMPLE PERIODS + ENROLLMENTS (for testing)
-- =======================================
-- Create two academic periods and corresponding enrollment windows
INSERT INTO Period (period_id, name, academic_year, semester, in_progress, created_at)
VALUES
    (gen_random_uuid(), '2025/2026 - Winter', '2025/2026', 'Winter', TRUE, CURRENT_TIMESTAMP),
    (gen_random_uuid(), '2025/2026 - Summer', '2025/2026', 'Summer', FALSE, CURRENT_TIMESTAMP)
RETURNING period_id;

-- Example enrollments tied to the Winter period (subject and year) and Summer
-- period (subject).
INSERT INTO Enrollment (enrollment_id, period_id, name, enrollment_type, year_of_study, program_id, faculty_id, start_date, end_date, is_active, created_at)
VALUES
    (gen_random_uuid(), (SELECT period_id FROM Period WHERE academic_year='2025/2026' AND semester='Winter' LIMIT 1), 'Subject Enrollment - Winter 2025/2026', 'subject', NULL, (SELECT program_id FROM Program LIMIT 1), (SELECT faculty_id FROM Faculty LIMIT 1), '2025-09-01'::timestamp, '2025-09-15'::timestamp, TRUE, CURRENT_TIMESTAMP),
    (gen_random_uuid(), (SELECT period_id FROM Period WHERE academic_year='2025/2026' AND semester='Winter' LIMIT 1), 'Schedule Unit Enrollment - Winter 2025/2026', 'schedule_unit', NULL, (SELECT program_id FROM Program LIMIT 1), (SELECT faculty_id FROM Faculty LIMIT 1), '2025-09-01'::timestamp, '2025-09-15'::timestamp, FALSE, CURRENT_TIMESTAMP),
    (gen_random_uuid(), (SELECT period_id FROM Period WHERE academic_year='2025/2026' AND semester='Winter' LIMIT 1), 'Year Enrollment - 2025/2026', 'year', NULL, (SELECT program_id FROM Program LIMIT 1), (SELECT faculty_id FROM Faculty LIMIT 1), '2025-08-01'::timestamp, '2025-09-30'::timestamp, FALSE, CURRENT_TIMESTAMP);
-- If you are applying this change to an existing database, run the following
-- migration SQL to add the new `Period` and `Enrollment` tables and migrate
-- old `EnrollmentPeriod` rows (if present) into the new model. Run these
-- statements in a transactional migration tool (Flyway/liquibase) or manually.
--
-- If you previously stored `in_progress` on enrollment windows and want to move it to
-- the `Period` table, you can add the column and then set it appropriately. To ensure
-- there is at most one `Period` with `in_progress = TRUE`, you can add a partial unique index:
--
-- ALTER TABLE Period ADD COLUMN IF NOT EXISTS in_progress BOOLEAN DEFAULT FALSE;
-- CREATE UNIQUE INDEX IF NOT EXISTS ux_period_inprogress_single ON Period(in_progress) WHERE in_progress = TRUE;

-- =======================================
-- SUBJECT ENROLLMENT REQUEST (ŽIADOSŤ O ZÁPIS PREDMETU)
-- Students request to enroll in subjects during enrollment period
-- Admin/System can approve or reject
-- =======================================
CREATE TABLE SubjectEnrollmentRequest (
    request_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES Students(student_id) ON DELETE CASCADE,
    subject_id UUID NOT NULL REFERENCES Subject(subject_id) ON DELETE CASCADE,
    period_id UUID REFERENCES Period(period_id) ON DELETE SET NULL,
    status VARCHAR(20) CHECK (status IN ('pending', 'approved', 'rejected', 'cancelled')) DEFAULT 'approved',
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    processed_at TIMESTAMP,
    processed_by UUID REFERENCES Users(user_id) ON DELETE SET NULL,
    notes TEXT,
    UNIQUE(student_id, subject_id)
);

-- =======================================
-- SCHEDULE UNIT ENROLLMENT (ZÁPIS DO ROZVRHOVEJ JEDNOTKY)
-- After subject enrollment, students select specific schedule units (lectures/seminars)
-- =======================================
CREATE TABLE ScheduleUnitEnrollment (
    enrollment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES Students(student_id) ON DELETE CASCADE,
    schedule_unit_id UUID NOT NULL REFERENCES ScheduleUnit(schedule_unit_id) ON DELETE CASCADE,
    period_id UUID REFERENCES Period(period_id) ON DELETE SET NULL,
    enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) CHECK (status IN ('active', 'dropped', 'completed')) DEFAULT 'active',
    UNIQUE(student_id, schedule_unit_id)
);

-- =======================================
-- HOUSING / ACCOMMODATION
-- Students can request accommodation for a specific enrollment period. When assigned,
-- an accommodation assignment is created and can be linked to finance charges.
-- =======================================
CREATE TABLE Accommodation (
    accommodation_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    name VARCHAR(255) NOT NULL,
    address TEXT,
    contact TEXT,
    capacity INT,
    notes TEXT,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP
);

CREATE TABLE AccommodationUnit (
    unit_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    accommodation_id UUID NOT NULL REFERENCES Accommodation(accommodation_id) ON DELETE CASCADE,
    unit_identifier VARCHAR(100), -- e.g. room number
    room_type VARCHAR(50),
    capacity INT DEFAULT 1,
    monthly_cost NUMERIC(12,2),
    is_available BOOLEAN DEFAULT TRUE,
    notes TEXT
);

CREATE TABLE AccommodationRequest (
    request_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES Students(student_id) ON DELETE CASCADE,
    period_id UUID NOT NULL REFERENCES Period(period_id) ON DELETE CASCADE,
    requested_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) CHECK (status IN ('pending','approved','rejected','cancelled')) DEFAULT 'pending',
    preferred_room_type VARCHAR(100),
    notes TEXT,
    processed_at TIMESTAMP,
    processed_by UUID REFERENCES Users(user_id) ON DELETE SET NULL,
    UNIQUE(student_id, period_id)
);

CREATE TABLE AccommodationAssignment (
    assignment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    request_id UUID REFERENCES AccommodationRequest(request_id) ON DELETE SET NULL,
    student_id UUID NOT NULL REFERENCES Students(student_id) ON DELETE CASCADE,
    unit_id UUID REFERENCES AccommodationUnit(unit_id) ON DELETE SET NULL,
    period_id UUID NOT NULL REFERENCES Period(period_id) ON DELETE CASCADE,
    assigned_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    released_at TIMESTAMP,
    status VARCHAR(20) CHECK (status IN ('active','released','cancelled')) DEFAULT 'active',
    notes TEXT,
    UNIQUE(student_id, period_id)
);

CREATE INDEX idx_accommodation_unit_accommodation ON AccommodationUnit(accommodation_id);
CREATE INDEX idx_accommodation_request_student_period ON AccommodationRequest(student_id, period_id DESC);
CREATE INDEX idx_accommodation_assignment_student_period ON AccommodationAssignment(student_id, period_id DESC);

-- =======================================
-- FINANCE: FEE TYPES, CHARGES, PAYMENTS
-- Track charges related to accommodation and other school fees per student and per period.
-- =======================================
CREATE TABLE FeeType (
    fee_type_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    code VARCHAR(50) UNIQUE NOT NULL, -- e.g., 'HOUSING', 'TUITION', 'LIBRARY'
    name VARCHAR(255) NOT NULL,
    description TEXT,
    is_recurring BOOLEAN DEFAULT FALSE,
    default_amount NUMERIC(12,2)
);

CREATE TABLE StudentCharge (
    charge_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES Students(student_id) ON DELETE CASCADE,
    period_id UUID REFERENCES Period(period_id) ON DELETE SET NULL,
    fee_type_id UUID NOT NULL REFERENCES FeeType(fee_type_id) ON DELETE CASCADE,
    amount NUMERIC(12,2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'EUR',
    description TEXT,
    related_assignment_id UUID REFERENCES AccommodationAssignment(assignment_id) ON DELETE SET NULL,
    created_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    due_date DATE,
    status VARCHAR(20) CHECK (status IN ('pending','paid','waived','cancelled')) DEFAULT 'pending',
    UNIQUE(student_id, fee_type_id, period_id, related_assignment_id)
);

CREATE INDEX idx_studentcharge_student_period ON StudentCharge(student_id, period_id DESC);

CREATE TABLE PaymentTransaction (
    transaction_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    charge_id UUID NOT NULL REFERENCES StudentCharge(charge_id) ON DELETE CASCADE,
    paid_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    amount NUMERIC(12,2) NOT NULL,
    currency VARCHAR(10) DEFAULT 'EUR',
    payment_method VARCHAR(50),
    reference VARCHAR(255),
    external_payment_id VARCHAR(255),
    created_by UUID REFERENCES Users(user_id) ON DELETE SET NULL
);

CREATE INDEX idx_paymenttransaction_charge ON PaymentTransaction(charge_id);

-- Note: When an accommodation assignment is approved, a corresponding StudentCharge of FeeType.code='HOUSING'
-- can be created and linked via `related_assignment_id` to the AccommodationAssignment row.

-- =======================================
-- INSERT FACULTY
-- Students confirm they will continue to next academic year
-- =======================================
CREATE TABLE YearEnrollment (
    enrollment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES Students(student_id) ON DELETE CASCADE,
    period_id UUID REFERENCES Period(period_id) ON DELETE SET NULL,
    academic_year VARCHAR(20) NOT NULL,
    target_year_of_study INT NOT NULL CHECK (target_year_of_study BETWEEN 1 AND 10),
    target_semester VARCHAR(10) CHECK (target_semester IN ('Winter', 'Summer')) NOT NULL,
    status VARCHAR(20) CHECK (status IN ('confirmed', 'pending', 'cancelled')) DEFAULT 'confirmed',
    confirmed_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    -- Admin approval metadata: who approved the student's year enrollment and when
    approved_by UUID,
    approved_at TIMESTAMP,
    notes TEXT,
    UNIQUE(student_id, academic_year, target_year_of_study, target_semester)
);

-- Ensure backwards-compatibility: if this file is executed against an existing DB,
-- add the approval columns if they are missing (safe, idempotent statements)
ALTER TABLE YearEnrollment ADD COLUMN IF NOT EXISTS approved_by UUID;
ALTER TABLE YearEnrollment ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP;

-- Add helpful indexes (idempotent)
CREATE INDEX IF NOT EXISTS idx_yearenrollment_approved_by ON YearEnrollment (approved_by);
CREATE INDEX IF NOT EXISTS idx_yearenrollment_approved_at ON YearEnrollment (approved_at);

-- =======================================
-- SCHEDULE ENROLLMENT (ZÁPIS DO ROZVRHU)
-- Tracks student enrollment in schedule units during enrollment period
-- =======================================
CREATE TABLE ScheduleEnrollment (
    enrollment_id UUID PRIMARY KEY DEFAULT gen_random_uuid(),
    student_id UUID NOT NULL REFERENCES Students(student_id) ON DELETE CASCADE,
    schedule_unit_id UUID NOT NULL REFERENCES ScheduleUnit(schedule_unit_id) ON DELETE CASCADE,
    period_id UUID REFERENCES Period(period_id) ON DELETE SET NULL,
    enrolled_at TIMESTAMP DEFAULT CURRENT_TIMESTAMP,
    status VARCHAR(20) CHECK (status IN ('enrolled', 'cancelled')) DEFAULT 'enrolled',
    -- Admin approval metadata
    approved_by UUID,
    approved_at TIMESTAMP,
    UNIQUE(student_id, schedule_unit_id)
);

-- Backwards-compatibility: add approval columns/indexes to ScheduleEnrollment if missing
ALTER TABLE ScheduleEnrollment ADD COLUMN IF NOT EXISTS approved_by UUID;
ALTER TABLE ScheduleEnrollment ADD COLUMN IF NOT EXISTS approved_at TIMESTAMP;
CREATE INDEX IF NOT EXISTS idx_scheduleenrollment_approved_by ON ScheduleEnrollment (approved_by);
CREATE INDEX IF NOT EXISTS idx_scheduleenrollment_approved_at ON ScheduleEnrollment (approved_at);

-- =======================================
-- INSERT FACULTY
-- =======================================
INSERT INTO Faculty (faculty_id, name, abbreviation, description)
VALUES (
    gen_random_uuid(),
    'Faculty of Informatics and Electrical Engineering',
    'FEI',
    'Fakulta informatiky a elektrotechniky TUKE'
)
RETURNING faculty_id faculty_uuid;

-- =======================================
-- INSERT PROGRAM (ODBOR)
-- =======================================
INSERT INTO Program (program_id, faculty_id, name, description, study_type, duration_years, info)
VALUES (
    gen_random_uuid(),
    (SELECT faculty_id FROM Faculty LIMIT 1),
    'Informatika',
    'Študijný program Informatika na FIIT TUKE',
    'Bc',
    3,
    'Zameranie na softvérové inžinierstvo, algoritmy a dátové štruktúry.'
)
RETURNING program_id program_uuid;

-- =======================================
-- INSERT USERS (Admin, Teachers, Students)
-- =======================================
INSERT INTO Users (user_id, username, password, email, role, is_active)
VALUES
  (gen_random_uuid(), 'admin01',  '$2a$12$aMHnr9RIhMZ6ELnpDezqtOYpM2up40.k7tUhnIFyDsntycvoxZ6vC', 'admin01@tuke.sk',  'admin', TRUE),
  -- Teachers (password is 'password' for all)
  (gen_random_uuid(), 'teacher01', '$2a$12$vooIOkpelBsfnTbGML.O7OTpdKa45JKP1p.uzH7gIMeOFg21fXfxu', 'teacher01@tuke.sk', 'teacher', TRUE),
  (gen_random_uuid(), 'teacher02', '$2a$12$vooIOkpelBsfnTbGML.O7OTpdKa45JKP1p.uzH7gIMeOFg21fXfxu', 'teacher02@tuke.sk', 'teacher', TRUE),
  (gen_random_uuid(), 'teacher03', '$2a$12$vooIOkpelBsfnTbGML.O7OTpdKa45JKP1p.uzH7gIMeOFg21fXfxu', 'teacher03@tuke.sk', 'teacher', TRUE),
  (gen_random_uuid(), 'teacher04', '$2a$12$vooIOkpelBsfnTbGML.O7OTpdKa45JKP1p.uzH7gIMeOFg21fXfxu', 'teacher04@tuke.sk', 'teacher', TRUE),
  (gen_random_uuid(), 'teacher05', '$2a$12$vooIOkpelBsfnTbGML.O7OTpdKa45JKP1p.uzH7gIMeOFg21fXfxu', 'teacher05@tuke.sk', 'teacher', TRUE),
  -- Student accounts (password is 'password' for all)
  (gen_random_uuid(), 'student01', '$2a$12$VXOq3zw182slSCSmJGubTegXln/5qE8SAoHyfI2m1hC7EMjkqZts6', 'student01@student.tuke.sk', 'student', TRUE),
  (gen_random_uuid(), 'student02', '$2a$12$VXOq3zw182slSCSmJGubTegXln/5qE8SAoHyfI2m1hC7EMjkqZts6', 'student02@student.tuke.sk', 'student', TRUE),
  (gen_random_uuid(), 'student03', '$2a$12$VXOq3zw182slSCSmJGubTegXln/5qE8SAoHyfI2m1hC7EMjkqZts6', 'student03@student.tuke.sk', 'student', TRUE),
  (gen_random_uuid(), 'student04', '$2a$12$VXOq3zw182slSCSmJGubTegXln/5qE8SAoHyfI2m1hC7EMjkqZts6', 'student04@student.tuke.sk', 'student', TRUE),
  (gen_random_uuid(), 'student05', '$2a$12$VXOq3zw182slSCSmJGubTegXln/5qE8SAoHyfI2m1hC7EMjkqZts6', 'student05@student.tuke.sk', 'student', TRUE),
  (gen_random_uuid(), 'student06', '$2a$12$VXOq3zw182slSCSmJGubTegXln/5qE8SAoHyfI2m1hC7EMjkqZts6', 'student06@student.tuke.sk', 'student', TRUE),
  (gen_random_uuid(), 'student07', '$2a$12$VXOq3zw182slSCSmJGubTegXln/5qE8SAoHyfI2m1hC7EMjkqZts6', 'student07@student.tuke.sk', 'student', TRUE),
  (gen_random_uuid(), 'student08', '$2a$12$VXOq3zw182slSCSmJGubTegXln/5qE8SAoHyfI2m1hC7EMjkqZts6', 'student08@student.tuke.sk', 'student', TRUE),
  (gen_random_uuid(), 'student09', '$2a$12$VXOq3zw182slSCSmJGubTegXln/5qE8SAoHyfI2m1hC7EMjkqZts6', 'student09@student.tuke.sk', 'student', TRUE),
  (gen_random_uuid(), 'student10', '$2a$12$VXOq3zw182slSCSmJGubTegXln/5qE8SAoHyfI2m1hC7EMjkqZts6', 'student10@student.tuke.sk', 'student', TRUE),
  (gen_random_uuid(), 'student11', '$2a$12$VXOq3zw182slSCSmJGubTegXln/5qE8SAoHyfI2m1hC7EMjkqZts6', 'student11@student.tuke.sk', 'student', TRUE),
  (gen_random_uuid(), 'student12', '$2a$12$VXOq3zw182slSCSmJGubTegXln/5qE8SAoHyfI2m1hC7EMjkqZts6', 'student12@student.tuke.sk', 'student', TRUE);


-- =======================================
-- INSERT TEACHERS (5 TEACHERS)
-- =======================================
INSERT INTO Teachers (
    teacher_id,
    user_id,
    faculty_id,
    name,
    position,
    office,
    consultation,
    phone,
    birth_date,
    nationality,
    consent_data,
    consent_offers
)
SELECT
    gen_random_uuid(),
    u.user_id,
    f.faculty_id,
    'prof. Ing. Jaroslav Porubän, PhD.',
    'Professor',
    'PK6-301',
    'Pondelok 14:00–16:00',
    '+421 905 111 111',
    '1975-03-15',
    'Slovak',
    'Yes',
    'Yes'
FROM Users u, Faculty f
WHERE u.username = 'teacher01'
LIMIT 1;

INSERT INTO Teachers (
    teacher_id,
    user_id,
    faculty_id,
    name,
    position,
    office,
    consultation,
    phone,
    birth_date,
    nationality,
    consent_data,
    consent_offers
)
SELECT
    gen_random_uuid(),
    u.user_id,
    f.faculty_id,
    'doc. Ing. Katarína Košická, PhD.',
    'Associate Professor',
    'PK6-315',
    'Utorok 10:00–12:00',
    '+421 905 222 222',
    '1980-07-22',
    'Slovak',
    'Yes',
    'Yes'
FROM Users u, Faculty f
WHERE u.username = 'teacher02'
LIMIT 1;

INSERT INTO Teachers (
    teacher_id,
    user_id,
    faculty_id,
    name,
    position,
    office,
    consultation,
    phone,
    birth_date,
    nationality,
    consent_data,
    consent_offers
)
SELECT
    gen_random_uuid(),
    u.user_id,
    f.faculty_id,
    'Ing. Peter Vanát, PhD.',
    'Assistant Professor',
    'PK6-208',
    'Streda 13:00–15:00',
    '+421 905 333 333',
    '1985-11-10',
    'Slovak',
    'Yes',
    'Yes'
FROM Users u, Faculty f
WHERE u.username = 'teacher03'
LIMIT 1;

INSERT INTO Teachers (
    teacher_id,
    user_id,
    faculty_id,
    name,
    position,
    office,
    consultation,
    phone,
    birth_date,
    nationality,
    consent_data,
    consent_offers
)
SELECT
    gen_random_uuid(),
    u.user_id,
    f.faculty_id,
    'doc. Ing. Marián Šimko, PhD.',
    'Associate Professor',
    'PK6-412',
    'Štvrtok 09:00–11:00',
    '+421 905 444 444',
    '1978-05-18',
    'Slovak',
    'Yes',
    'Yes'
FROM Users u, Faculty f
WHERE u.username = 'teacher04'
LIMIT 1;

INSERT INTO Teachers (
    teacher_id,
    user_id,
    faculty_id,
    name,
    position,
    office,
    consultation,
    phone,
    birth_date,
    nationality,
    consent_data,
    consent_offers
)
SELECT
    gen_random_uuid(),
    u.user_id,
    f.faculty_id,
    'Ing. Alena Bieliková, PhD.',
    'Assistant Professor',
    'PK6-225',
    'Piatok 10:00–12:00',
    '+421 905 555 555',
    '1988-09-25',
    'Slovak',
    'Yes',
    'Yes'
FROM Users u, Faculty f
WHERE u.username = 'teacher05'
LIMIT 1;

-- =======================================
-- INSERT STUDENTS - Diverse set for group distribution demo
-- =======================================

-- 📚 Year 1 Winter semester students (will enroll in Winter subjects)
INSERT INTO Students (student_id, user_id, faculty_id, program_id, name, chip_card, student_number, study_number,
    birth_date, birth_place, personal_id, id_card, passport, nationality, marital_status,
    health_status, permanent_address, postal_address, phone, bank_account, bank_iban,
    consent_data, consent_offers, variable_symbol_housing, variable_symbol_study,
    variable_symbol_other, current_year_of_study, current_semester)
SELECT gen_random_uuid(), u.user_id, f.faculty_id, p.program_id,
    'Bc. Jana Nováková', '36145173760201111 ISIC', 'S2422114100', 'S2422114100-2625T02',
    '2003-03-20', 'Bratislava', '030320/1234', 'BA123456', 'SKP1111111', 'Slovak', 'Single',
    'Healthy', 'Hlavná 1, Bratislava', 'Hlavná 1, Bratislava', '+421 904 111 111',
    '1234567890/0900', 'SK9709000000001234567890', 'Yes', 'Yes',
    '2024000711', ARRAY['2622008527'], ARRAY['2624015693'], 1, 'Winter'
FROM Users u, Faculty f, Program p WHERE u.username = 'student01' AND p.name = 'Informatika' LIMIT 1;

INSERT INTO Students (student_id, user_id, faculty_id, program_id, name, chip_card, student_number, study_number,
    birth_date, birth_place, personal_id, id_card, passport, nationality, marital_status,
    health_status, permanent_address, postal_address, phone, bank_account, bank_iban,
    consent_data, consent_offers, variable_symbol_housing, variable_symbol_study,
    variable_symbol_other, current_year_of_study, current_semester)
SELECT gen_random_uuid(), u.user_id, f.faculty_id, p.program_id,
    'Bc. Peter Horváth', '36145173760202222 ISIC', 'S2422114101', 'S2422114101-2625T02',
    '2003-07-15', 'Košice', '030715/2345', 'KE234567', 'SKP2222222', 'Slovak', 'Single',
    'Healthy', 'Ulica 2, Košice', 'Ulica 2, Košice', '+421 904 222 222',
    '2345678901/0900', 'SK9709000000002345678901', 'Yes', 'Yes',
    '2024000712', ARRAY['2622008528'], ARRAY['2624015694'], 1, 'Winter'
FROM Users u, Faculty f, Program p WHERE u.username = 'student02' AND p.name = 'Informatika' LIMIT 1;

INSERT INTO Students (student_id, user_id, faculty_id, program_id, name, chip_card, student_number, study_number,
    birth_date, birth_place, personal_id, id_card, passport, nationality, marital_status,
    health_status, permanent_address, postal_address, phone, bank_account, bank_iban,
    consent_data, consent_offers, variable_symbol_housing, variable_symbol_study,
    variable_symbol_other, current_year_of_study, current_semester)
SELECT gen_random_uuid(), u.user_id, f.faculty_id, p.program_id,
    'Bc. Zuzana Malá', '36145173760203333 ISIC', 'S2422114102', 'S2422114102-2625T02',
    '2003-11-30', 'Žilina', '031130/3456', 'ZA345678', 'SKP3333333', 'Slovak', 'Single',
    'Healthy', 'Námestie 3, Žilina', 'Námestie 3, Žilina', '+421 904 333 333',
    '3456789012/0900', 'SK9709000000003456789012', 'Yes', 'Yes',
    '2024000713', ARRAY['2622008529'], ARRAY['2624015695'], 1, 'Winter'
FROM Users u, Faculty f, Program p WHERE u.username = 'student03' AND p.name = 'Informatika' LIMIT 1;

INSERT INTO Students (student_id, user_id, faculty_id, program_id, name, chip_card, student_number, study_number,
    birth_date, birth_place, personal_id, id_card, passport, nationality, marital_status,
    health_status, permanent_address, postal_address, phone, bank_account, bank_iban,
    consent_data, consent_offers, variable_symbol_housing, variable_symbol_study,
    variable_symbol_other, current_year_of_study, current_semester)
SELECT gen_random_uuid(), u.user_id, f.faculty_id, p.program_id,
    'Bc. Tomáš Veselý', '36145173760204444 ISIC', 'S2422114103', 'S2422114103-2625T02',
    '2003-05-10', 'Prešov', '030510/4567', 'PO456789', 'SKP4444444', 'Slovak', 'Single',
    'Healthy', 'Poštová 4, Prešov', 'Poštová 4, Prešov', '+421 904 444 444',
    '4567890123/0900', 'SK9709000000004567890123', 'Yes', 'Yes',
    '2024000714', ARRAY['2622008530'], ARRAY['2624015696'], 1, 'Winter'
FROM Users u, Faculty f, Program p WHERE u.username = 'student04' AND p.name = 'Informatika' LIMIT 1;

INSERT INTO Students (student_id, user_id, faculty_id, program_id, name, chip_card, student_number, study_number,
    birth_date, birth_place, personal_id, id_card, passport, nationality, marital_status,
    health_status, permanent_address, postal_address, phone, bank_account, bank_iban,
    consent_data, consent_offers, variable_symbol_housing, variable_symbol_study,
    variable_symbol_other, current_year_of_study, current_semester)
SELECT gen_random_uuid(), u.user_id, f.faculty_id, p.program_id,
    'Bc. Lucia Krajčírová', '36145173760205555 ISIC', 'S2422114104', 'S2422114104-2625T02',
    '2003-09-25', 'Nitra', '030925/5678', 'NR567890', 'SKP5555555', 'Slovak', 'Single',
    'Healthy', 'Štefánikova 5, Nitra', 'Štefánikova 5, Nitra', '+421 904 555 555',
    '5678901234/0900', 'SK9709000000005678901234', 'Yes', 'Yes',
    '2024000715', ARRAY['2622008531'], ARRAY['2624015697'], 1, 'Winter'
FROM Users u, Faculty f, Program p WHERE u.username = 'student05' AND p.name = 'Informatika' LIMIT 1;

-- ☀️ Year 1 Summer semester students (will enroll in Summer subjects)
INSERT INTO Students (student_id, user_id, faculty_id, program_id, name, chip_card, student_number, study_number,
    birth_date, birth_place, personal_id, id_card, passport, nationality, marital_status,
    health_status, permanent_address, postal_address, phone, bank_account, bank_iban,
    consent_data, consent_offers, variable_symbol_housing, variable_symbol_study,
    variable_symbol_other, current_year_of_study, current_semester)
SELECT gen_random_uuid(), u.user_id, f.faculty_id, p.program_id,
    'Bc. Adam Novák', '36145173760206666 ISIC', 'S2422114105', 'S2422114105-2625T02',
    '2003-01-10', 'Martin', '030110/6789', 'MT678901', 'SKP6666666', 'Slovak', 'Single',
    'Healthy', 'Bernolákova 6, Martin', 'Bernolákova 6, Martin', '+421 904 666 666',
    '6789012345/0900', 'SK9709000000006789012345', 'Yes', 'Yes',
    '2024000716', ARRAY['2622008532'], ARRAY['2624015698'], 1, 'Summer'
FROM Users u, Faculty f, Program p WHERE u.username = 'student06' AND p.name = 'Informatika' LIMIT 1;

INSERT INTO Students (student_id, user_id, faculty_id, program_id, name, chip_card, student_number, study_number,
    birth_date, birth_place, personal_id, id_card, passport, nationality, marital_status,
    health_status, permanent_address, postal_address, phone, bank_account, bank_iban,
    consent_data, consent_offers, variable_symbol_housing, variable_symbol_study,
    variable_symbol_other, current_year_of_study, current_semester)
SELECT gen_random_uuid(), u.user_id, f.faculty_id, p.program_id,
    'Bc. Eva Kováčová', '36145173760207777 ISIC', 'S2422114106', 'S2422114106-2625T02',
    '2003-02-14', 'Trenčín', '030214/7890', 'TN789012', 'SKP7777777', 'Slovak', 'Single',
    'Healthy', 'Mierová 7, Trenčín', 'Mierová 7, Trenčín', '+421 904 777 777',
    '7890123456/0900', 'SK9709000000007890123456', 'Yes', 'Yes',
    '2024000717', ARRAY['2622008533'], ARRAY['2624015699'], 1, 'Summer'
FROM Users u, Faculty f, Program p WHERE u.username = 'student07' AND p.name = 'Informatika' LIMIT 1;

INSERT INTO Students (student_id, user_id, faculty_id, program_id, name, chip_card, student_number, study_number,
    birth_date, birth_place, personal_id, id_card, passport, nationality, marital_status,
    health_status, permanent_address, postal_address, phone, bank_account, bank_iban,
    consent_data, consent_offers, variable_symbol_housing, variable_symbol_study,
    variable_symbol_other, current_year_of_study, current_semester)
SELECT gen_random_uuid(), u.user_id, f.faculty_id, p.program_id,
    'Bc. Filip Balog', '36145173760208888 ISIC', 'S2422114107', 'S2422114107-2625T02',
    '2003-04-18', 'Poprad', '030418/8901', 'PP890123', 'SKP8888888', 'Slovak', 'Single',
    'Healthy', 'Vysoká 8, Poprad', 'Vysoká 8, Poprad', '+421 904 888 888',
    '8901234567/0900', 'SK9709000000008901234567', 'Yes', 'Yes',
    '2024000718', ARRAY['2622008534'], ARRAY['2624015700'], 1, 'Summer'
FROM Users u, Faculty f, Program p WHERE u.username = 'student08' AND p.name = 'Informatika' LIMIT 1;

-- 🎓 Year 2 Winter semester students (different year for group separation)
INSERT INTO Students (student_id, user_id, faculty_id, program_id, name, chip_card, student_number, study_number,
    birth_date, birth_place, personal_id, id_card, passport, nationality, marital_status,
    health_status, permanent_address, postal_address, phone, bank_account, bank_iban,
    consent_data, consent_offers, variable_symbol_housing, variable_symbol_study,
    variable_symbol_other, current_year_of_study, current_semester)
SELECT gen_random_uuid(), u.user_id, f.faculty_id, p.program_id,
    'Bc. Martin Kováč', '36145173760200999 ISIC', 'S2422114099', 'S2422114099-2625T02',
    '2002-06-15', 'Košice', '020615/6543', 'KE123456', 'SKP9876543', 'Slovak', 'Single',
    'Healthy', 'Trieda SNP 45, Košice', 'Trieda SNP 45, Košice', '+421 904 555 888',
    '5191368029/0900', 'SK9709000000005191368029', 'Yes', 'Yes',
    '2024000710', ARRAY['2622008526', '2623013791'], ARRAY['2624015692'], 2, 'Winter'
FROM Users u, Faculty f, Program p WHERE u.username = 'student09' AND p.name = 'Informatika' LIMIT 1;

INSERT INTO Students (student_id, user_id, faculty_id, program_id, name, chip_card, student_number, study_number,
    birth_date, birth_place, personal_id, id_card, passport, nationality, marital_status,
    health_status, permanent_address, postal_address, phone, bank_account, bank_iban,
    consent_data, consent_offers, variable_symbol_housing, variable_symbol_study,
    variable_symbol_other, current_year_of_study, current_semester)
SELECT gen_random_uuid(), u.user_id, f.faculty_id, p.program_id,
    'Bc. Simona Tóthová', '36145173760209999 ISIC', 'S2422114108', 'S2422114108-2625T02',
    '2002-08-20', 'Banská Bystrica', '020820/9012', 'BB901234', 'SKP9999999', 'Slovak', 'Single',
    'Healthy', 'Lazovná 9, Banská Bystrica', 'Lazovná 9, Banská Bystrica', '+421 904 999 999',
    '9012345678/0900', 'SK9709000000009012345678', 'Yes', 'Yes',
    '2024000719', ARRAY['2622008535'], ARRAY['2624015701'], 2, 'Winter'
FROM Users u, Faculty f, Program p WHERE u.username = 'student10' AND p.name = 'Informatika' LIMIT 1;

-- 📘 Year 1 Winter students with only ONE subject enrolled (to show different grouping)
INSERT INTO Students (student_id, user_id, faculty_id, program_id, name, chip_card, student_number, study_number,
    birth_date, birth_place, personal_id, id_card, passport, nationality, marital_status,
    health_status, permanent_address, postal_address, phone, bank_account, bank_iban,
    consent_data, consent_offers, variable_symbol_housing, variable_symbol_study,
    variable_symbol_other, current_year_of_study, current_semester)
SELECT gen_random_uuid(), u.user_id, f.faculty_id, p.program_id,
    'Bc. Róbert Varga', '36145173760210000 ISIC', 'S2422114109', 'S2422114109-2625T02',
    '2003-06-05', 'Liptovský Mikuláš', '030605/0123', 'LM012345', 'SKP0000000', 'Slovak', 'Single',
    'Healthy', 'Štúrova 10, Liptovský Mikuláš', 'Štúrova 10, Liptovský Mikuláš', '+421 904 000 000',
    '0123456789/0900', 'SK9709000000000123456789', 'Yes', 'Yes',
    '2024000720', ARRAY['2622008536'], ARRAY['2624015702'], 1, 'Winter'
FROM Users u, Faculty f, Program p WHERE u.username = 'student11' AND p.name = 'Informatika' LIMIT 1;

INSERT INTO Students (student_id, user_id, faculty_id, program_id, name, chip_card, student_number, study_number,
    birth_date, birth_place, personal_id, id_card, passport, nationality, marital_status,
    health_status, permanent_address, postal_address, phone, bank_account, bank_iban,
    consent_data, consent_offers, variable_symbol_housing, variable_symbol_study,
    variable_symbol_other, current_year_of_study, current_semester)
SELECT gen_random_uuid(), u.user_id, f.faculty_id, p.program_id,
    'Bc. Michaela Slováková', '36145173760211111 ISIC', 'S2422114110', 'S2422114110-2625T02',
    '2003-09-12', 'Zvolen', '030912/1234', 'ZV123456', 'SKP1010101', 'Slovak', 'Single',
    'Healthy', 'Nám. slobody 11, Zvolen', 'Nám. slobody 11, Zvolen', '+421 904 101 010',
    '1234567890/0900', 'SK9709000000001234567890', 'Yes', 'Yes',
    '2024000721', ARRAY['2622008537'], ARRAY['2624015703'], 1, 'Winter'
FROM Users u, Faculty f, Program p WHERE u.username = 'student12' AND p.name = 'Informatika' LIMIT 1;

-- =======================================
-- INSERT ROOMS (Multiple rooms for scheduling)
-- =======================================
INSERT INTO Room (room_id, faculty_id, name, capacity, is_free)
SELECT gen_random_uuid(), f.faculty_id, 'PK6-108', 30, TRUE
FROM Faculty f LIMIT 1;

INSERT INTO Room (room_id, faculty_id, name, capacity, is_free)
SELECT gen_random_uuid(), f.faculty_id, 'PK6-109', 25, TRUE
FROM Faculty f LIMIT 1;

INSERT INTO Room (room_id, faculty_id, name, capacity, is_free)
SELECT gen_random_uuid(), f.faculty_id, 'PK6-212', 40, TRUE
FROM Faculty f LIMIT 1;

INSERT INTO Room (room_id, faculty_id, name, capacity, is_free)
SELECT gen_random_uuid(), f.faculty_id, 'PK6-301', 35, TRUE
FROM Faculty f LIMIT 1;

INSERT INTO Room (room_id, faculty_id, name, capacity, is_free)
SELECT gen_random_uuid(), f.faculty_id, 'PK6-305', 28, TRUE
FROM Faculty f LIMIT 1;

INSERT INTO Room (room_id, faculty_id, name, capacity, is_free)
SELECT gen_random_uuid(), f.faculty_id, 'A-105', 50, TRUE
FROM Faculty f LIMIT 1;

INSERT INTO Room (room_id, faculty_id, name, capacity, is_free)
SELECT gen_random_uuid(), f.faculty_id, 'A-201', 45, TRUE
FROM Faculty f LIMIT 1;

INSERT INTO Room (room_id, faculty_id, name, capacity, is_free)
SELECT gen_random_uuid(), f.faculty_id, 'B-303', 32, TRUE
FROM Faculty f LIMIT 1;

-- =======================================
-- SEED: Fee types, accommodations, requests, assignments, charges, payments
-- These are dummy/sample rows for development/testing. They rely on Students and
-- the `Period` and `Enrollment` sample rows created above. The queries use
-- `SELECT ... LIMIT 1` to attach sample rows to the first matching student/period/user.
-- =======================================

-- Fee types (housing, tuition, registration, library)
INSERT INTO FeeType (fee_type_id, code, name, description, is_recurring, default_amount)
VALUES
    (gen_random_uuid(), 'HOUSING', 'Housing fee', 'Monthly accommodation fee', TRUE, 150.00),
    (gen_random_uuid(), 'TUITION', 'Tuition fee', 'Semester tuition fee', FALSE, 0.00),
    (gen_random_uuid(), 'REGISTRATION', 'Registration fee', 'Administrative registration fee', FALSE, 20.00),
    (gen_random_uuid(), 'LIBRARY', 'Library fine', 'Late return or lost item fine', FALSE, 5.00)
ON CONFLICT (code) DO NOTHING;

-- Create a sample accommodation (dormitory) and a few units
INSERT INTO Accommodation (accommodation_id, name, address, contact, capacity, notes)
VALUES (gen_random_uuid(), 'Dormitory A', 'Dorm street 1, Košice', '+421 55 123 4567', 200, 'Main student dormitory')
ON CONFLICT DO NOTHING;

INSERT INTO AccommodationUnit (unit_id, accommodation_id, unit_identifier, room_type, capacity, monthly_cost, is_available, notes)
SELECT gen_random_uuid(), a.accommodation_id, 'A-101', 'single', 1, 120.00, TRUE, 'Ground floor - near canteen' FROM Accommodation a WHERE a.name = 'Dormitory A' LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO AccommodationUnit (unit_id, accommodation_id, unit_identifier, room_type, capacity, monthly_cost, is_available, notes)
SELECT gen_random_uuid(), a.accommodation_id, 'A-102', 'single', 1, 120.00, TRUE, 'Second floor' FROM Accommodation a WHERE a.name = 'Dormitory A' LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO AccommodationUnit (unit_id, accommodation_id, unit_identifier, room_type, capacity, monthly_cost, is_available, notes)
SELECT gen_random_uuid(), a.accommodation_id, 'A-103', 'double', 2, 80.00, TRUE, 'Shared room' FROM Accommodation a WHERE a.name = 'Dormitory A' LIMIT 1
ON CONFLICT DO NOTHING;

-- Insert a sample accommodation request for the first student (approved)
INSERT INTO AccommodationRequest (request_id, student_id, period_id, requested_at, status, preferred_room_type, notes, processed_at, processed_by)
SELECT gen_random_uuid(), s.student_id, p.period_id, CURRENT_TIMESTAMP, 'approved', 'single', 'Prefer quiet side', CURRENT_TIMESTAMP, (SELECT user_id FROM Users WHERE username = 'admin01' LIMIT 1)
FROM Students s, Period p
WHERE s.name ILIKE 'Bc. Jana Nov%' AND p.in_progress = TRUE
LIMIT 1;

-- Create an assignment for that request and assign unit A-101
INSERT INTO AccommodationAssignment (assignment_id, request_id, student_id, unit_id, period_id, assigned_at, status, notes)
SELECT gen_random_uuid(), r.request_id, r.student_id, u.unit_id, r.period_id, CURRENT_TIMESTAMP, 'active', 'Auto-assigned for demo'
FROM AccommodationRequest r
JOIN AccommodationUnit u ON u.unit_identifier = 'A-101'
WHERE r.student_id = (SELECT student_id FROM Students WHERE name ILIKE 'Bc. Jana Nov%' LIMIT 1)
LIMIT 1;

-- Create a StudentCharge for the housing assignment (monthly cost)
INSERT INTO StudentCharge (charge_id, student_id, period_id, fee_type_id, amount, currency, description, related_assignment_id, created_at, due_date, status)
SELECT gen_random_uuid(), a.student_id, a.period_id, ft.fee_type_id, COALESCE(u.monthly_cost, ft.default_amount, 0.00), 'EUR', 'Monthly housing fee for assigned unit', a.assignment_id, CURRENT_TIMESTAMP, (CURRENT_DATE + INTERVAL '30 days')::date, 'pending'
FROM AccommodationAssignment a
JOIN AccommodationUnit u ON u.unit_id = a.unit_id
JOIN FeeType ft ON ft.code = 'HOUSING'
WHERE a.student_id = (SELECT student_id FROM Students WHERE name ILIKE 'Bc. Jana Nov%' LIMIT 1)
LIMIT 1;

-- Create a PaymentTransaction for one of the generated charges (simulate payment)
INSERT INTO PaymentTransaction (transaction_id, charge_id, paid_at, amount, currency, payment_method, reference, external_payment_id, created_by)
SELECT gen_random_uuid(), sc.charge_id, CURRENT_TIMESTAMP, sc.amount, sc.currency, 'bank_transfer', 'demo-ref-001', 'ext-demo-001', (SELECT user_id FROM Users WHERE username = 'admin01' LIMIT 1)
FROM StudentCharge sc
WHERE sc.related_assignment_id IS NOT NULL
LIMIT 1;

-- Optionally mark that charge as paid (uncomment if desired during testing)
-- UPDATE StudentCharge SET status = 'paid' WHERE charge_id IN (SELECT charge_id FROM StudentCharge WHERE related_assignment_id IS NOT NULL LIMIT 1);


-- =======================================
-- INSERT SUBJECTS (YEAR 1) with more details
-- =======================================

-- 🧮 Winter semester
INSERT INTO Subject (subject_id, program_id, faculty_id, name, code, credits, year, semester, evaluation_type, zapocet_percent, exam_percent)
SELECT
    gen_random_uuid(),
    p.program_id,
    f.faculty_id,
    'Programovanie 1',
    'INF-101',
    6,
    1,
    'Winter',
    'Zápočet + Skúška',
    '40%',
    '60%'
FROM Program p, Faculty f
WHERE p.name = 'Informatika'
LIMIT 1;

INSERT INTO Subject (subject_id, program_id, faculty_id, name, code, credits, year, semester, evaluation_type, zapocet_percent, exam_percent)
SELECT
    gen_random_uuid(),
    p.program_id,
    f.faculty_id,
    'Diskrétna matematika',
    'MAT-102',
    5,
    1,
    'Winter',
    'Skúška',
    NULL,
    '100%'
FROM Program p, Faculty f
WHERE p.name = 'Informatika'
LIMIT 1;

INSERT INTO Subject (subject_id, program_id, faculty_id, name, code, credits, year, semester, evaluation_type, zapocet_percent, exam_percent)
SELECT
    gen_random_uuid(),
    p.program_id,
    f.faculty_id,
    'Úvod do informatiky',
    'INF-100',
    4,
    1,
    'Winter',
    'Zápočet + Skúška',
    '50%',
    '50%'
FROM Program p, Faculty f
WHERE p.name = 'Informatika'
LIMIT 1;

-- 🧠 Summer semester
INSERT INTO Subject (subject_id, program_id, faculty_id, name, code, credits, year, semester, evaluation_type, zapocet_percent, exam_percent)
SELECT
    gen_random_uuid(),
    p.program_id,
    f.faculty_id,
    'Programovanie 2',
    'INF-201',
    6,
    1,
    'Summer',
    'Zápočet + Skúška',
    '40%',
    '60%'
FROM Program p, Faculty f
WHERE p.name = 'Informatika'
LIMIT 1;

INSERT INTO Subject (subject_id, program_id, faculty_id, name, code, credits, year, semester, evaluation_type, zapocet_percent, exam_percent)
SELECT
    gen_random_uuid(),
    p.program_id,
    f.faculty_id,
    'Dátové štruktúry',
    'INF-202',
    5,
    1,
    'Summer',
    'Zápočet + Skúška',
    '30%',
    '70%'
FROM Program p, Faculty f
WHERE p.name = 'Informatika'
LIMIT 1;

INSERT INTO Subject (subject_id, program_id, faculty_id, name, code, credits, year, semester, evaluation_type, zapocet_percent, exam_percent)
SELECT
    gen_random_uuid(),
    p.program_id,
    f.faculty_id,
    'Databázové systémy',
    'INF-203',
    5,
    1,
    'Summer',
    'Zápočet + Skúška',
    '40%',
    '60%'
FROM Program p, Faculty f
WHERE p.name = 'Informatika'
LIMIT 1;

-- =======================================
-- ASSIGN TEACHERS TO SUBJECTS (SubjectTeacher)
-- =======================================

-- Programovanie 1 -> prof. Porubän (leader) + doc. Košická (lecturer)
INSERT INTO SubjectTeacher (subject_id, teacher_id, role, period_id)
SELECT s.subject_id, t.teacher_id, 'leader', p.period_id
FROM Subject s, Teachers t, Period p
WHERE s.name = 'Programovanie 1' AND t.name = 'prof. Ing. Jaroslav Porubän, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectTeacher (subject_id, teacher_id, role, period_id)
SELECT s.subject_id, t.teacher_id, 'lecturer', p.period_id
FROM Subject s, Teachers t, Period p
WHERE s.name = 'Programovanie 1' AND t.name = 'doc. Ing. Katarína Košická, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectTeacher (subject_id, teacher_id, role, period_id)
SELECT s.subject_id, t.teacher_id, 'leader', p.period_id
FROM Subject s, Teachers t, Period p
WHERE s.name = 'Diskrétna matematika' AND t.name = 'doc. Ing. Marián Šimko, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectTeacher (subject_id, teacher_id, role, period_id)
SELECT s.subject_id, t.teacher_id, 'leader', p.period_id
FROM Subject s, Teachers t, Period p
WHERE s.name = 'Úvod do informatiky' AND t.name = 'Ing. Peter Vanát, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectTeacher (subject_id, teacher_id, role, period_id)
SELECT s.subject_id, t.teacher_id, 'leader', p.period_id
FROM Subject s, Teachers t, Period p
WHERE s.name = 'Programovanie 2' AND t.name = 'prof. Ing. Jaroslav Porubän, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectTeacher (subject_id, teacher_id, role, period_id)
SELECT s.subject_id, t.teacher_id, 'tutor', p.period_id
FROM Subject s, Teachers t, Period p
WHERE s.name = 'Programovanie 2' AND t.name = 'Ing. Alena Bieliková, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectTeacher (subject_id, teacher_id, role, period_id)
SELECT s.subject_id, t.teacher_id, 'leader', p.period_id
FROM Subject s, Teachers t, Period p
WHERE s.name = 'Dátové štruktúry' AND t.name = 'doc. Ing. Katarína Košická, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectTeacher (subject_id, teacher_id, role, period_id)
SELECT s.subject_id, t.teacher_id, 'leader', p.period_id
FROM Subject s, Teachers t, Period p
WHERE s.name = 'Databázové systémy' AND t.name = 'Ing. Peter Vanát, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectTeacher (subject_id, teacher_id, role, period_id)
SELECT s.subject_id, t.teacher_id, 'lecturer', p.period_id
FROM Subject s, Teachers t, Period p
WHERE s.name = 'Databázové systémy' AND t.name = 'doc. Ing. Marián Šimko, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

-- =======================================
-- CREATE SCHEDULE UNITS (Prednášky a Cvičenia)
-- =======================================

-- Programovanie 1 - Prednáška (prof. Porubän, Monday 10:00-11:30)
INSERT INTO ScheduleUnit (schedule_unit_id, subject_id, period_id, room_id, teacher_id, start_time, end_time, day_of_week, type, notes)
SELECT 
        gen_random_uuid(),
        s.subject_id,
        p.period_id,
        r.room_id,
        t.teacher_id,
        '2025-11-10 10:00:00'::timestamp,
        '2025-11-10 11:30:00'::timestamp,
        'Monday',
        'Prednáška',
        'Úvodná prednáška do programovania'
FROM Subject s, Room r, Teachers t, Period p
WHERE s.name = 'Programovanie 1' 
    AND r.name = 'A-105'
    AND t.name = 'prof. Ing. Jaroslav Porubän, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

-- Programovanie 1 - Cvičenie (doc. Košická, Wednesday 14:00-15:30)
INSERT INTO ScheduleUnit (schedule_unit_id, subject_id, period_id, room_id, teacher_id, start_time, end_time, day_of_week, type, notes)
SELECT 
        gen_random_uuid(),
        s.subject_id,
        p.period_id,
        r.room_id,
        t.teacher_id,
        '2025-11-12 14:00:00'::timestamp,
        '2025-11-12 15:30:00'::timestamp,
        'Wednesday',
        'Cvičenie',
        'Praktické cvičenia z programovania'
FROM Subject s, Room r, Teachers t, Period p
WHERE s.name = 'Programovanie 1' 
    AND r.name = 'PK6-108'
    AND t.name = 'doc. Ing. Katarína Košická, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

-- Diskrétna matematika - Prednáška (doc. Šimko, Tuesday 12:00-13:30)
INSERT INTO ScheduleUnit (schedule_unit_id, subject_id, period_id, room_id, teacher_id, start_time, end_time, day_of_week, type, notes)
SELECT 
        gen_random_uuid(),
        s.subject_id,
        p.period_id,
        r.room_id,
        t.teacher_id,
        '2025-11-11 12:00:00'::timestamp,
        '2025-11-11 13:30:00'::timestamp,
        'Tuesday',
        'Prednáška',
        'Teória grafov a kombinatorika'
FROM Subject s, Room r, Teachers t, Period p
WHERE s.name = 'Diskrétna matematika' 
    AND r.name = 'A-201'
    AND t.name = 'doc. Ing. Marián Šimko, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

-- Úvod do informatiky - Prednáška (Ing. Vanát, Thursday 08:00-09:30)
INSERT INTO ScheduleUnit (schedule_unit_id, subject_id, period_id, room_id, teacher_id, start_time, end_time, day_of_week, type, notes)
SELECT 
        gen_random_uuid(),
        s.subject_id,
        p.period_id,
        r.room_id,
        t.teacher_id,
        '2025-11-13 08:00:00'::timestamp,
        '2025-11-13 09:30:00'::timestamp,
        'Thursday',
        'Prednáška',
        'Základy informatiky a výpočtovej techniky'
FROM Subject s, Room r, Teachers t, Period p
WHERE s.name = 'Úvod do informatiky' 
    AND r.name = 'PK6-212'
    AND t.name = 'Ing. Peter Vanát, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

-- Programovanie 2 - Prednáška (prof. Porubän, Monday 14:00-15:30)
INSERT INTO ScheduleUnit (schedule_unit_id, subject_id, period_id, room_id, teacher_id, start_time, end_time, day_of_week, type, notes)
SELECT 
        gen_random_uuid(),
        s.subject_id,
        p.period_id,
        r.room_id,
        t.teacher_id,
        '2025-11-10 14:00:00'::timestamp,
        '2025-11-10 15:30:00'::timestamp,
        'Monday',
        'Prednáška',
        'Objektovo-orientované programovanie'
FROM Subject s, Room r, Teachers t, Period p
WHERE s.name = 'Programovanie 2' 
    AND r.name = 'A-105'
    AND t.name = 'prof. Ing. Jaroslav Porubän, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

-- Programovanie 2 - Cvičenie (Ing. Bieliková, Friday 10:00-11:30)
INSERT INTO ScheduleUnit (schedule_unit_id, subject_id, period_id, room_id, teacher_id, start_time, end_time, day_of_week, type, notes)
SELECT 
        gen_random_uuid(),
        s.subject_id,
        p.period_id,
        r.room_id,
        t.teacher_id,
        '2025-11-14 10:00:00'::timestamp,
        '2025-11-14 11:30:00'::timestamp,
        'Friday',
        'Cvičenie',
        'Laboratórne cvičenia - OOP projekty'
FROM Subject s, Room r, Teachers t, Period p
WHERE s.name = 'Programovanie 2' 
    AND r.name = 'PK6-109'
    AND t.name = 'Ing. Alena Bieliková, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

-- Dátové štruktúry - Prednáška (doc. Košická, Tuesday 10:00-11:30)
INSERT INTO ScheduleUnit (schedule_unit_id, subject_id, period_id, room_id, teacher_id, start_time, end_time, day_of_week, type, notes)
SELECT 
        gen_random_uuid(),
        s.subject_id,
        p.period_id,
        r.room_id,
        t.teacher_id,
        '2025-11-11 10:00:00'::timestamp,
        '2025-11-11 11:30:00'::timestamp,
        'Tuesday',
        'Prednáška',
        'Pokročilé dátové štruktúry a algoritmy'
FROM Subject s, Room r, Teachers t, Period p
WHERE s.name = 'Dátové štruktúry' 
    AND r.name = 'PK6-301'
    AND t.name = 'doc. Ing. Katarína Košická, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

-- Databázové systémy - Prednáška (Ing. Vanát, Wednesday 10:00-11:30)
INSERT INTO ScheduleUnit (schedule_unit_id, subject_id, period_id, room_id, teacher_id, start_time, end_time, day_of_week, type, notes)
SELECT 
        gen_random_uuid(),
        s.subject_id,
        p.period_id,
        r.room_id,
        t.teacher_id,
        '2025-11-12 10:00:00'::timestamp,
        '2025-11-12 11:30:00'::timestamp,
        'Wednesday',
        'Prednáška',
        'Relačné databázy a SQL'
FROM Subject s, Room r, Teachers t, Period p
WHERE s.name = 'Databázové systémy' 
    AND r.name = 'PK6-305'
    AND t.name = 'Ing. Peter Vanát, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

-- Databázové systémy - Cvičenie (doc. Šimko, Thursday 14:00-15:30)
INSERT INTO ScheduleUnit (schedule_unit_id, subject_id, period_id, room_id, teacher_id, start_time, end_time, day_of_week, type, notes)
SELECT 
        gen_random_uuid(),
        s.subject_id,
        p.period_id,
        r.room_id,
        t.teacher_id,
        '2025-11-13 14:00:00'::timestamp,
        '2025-11-13 15:30:00'::timestamp,
        'Thursday',
        'Cvičenie',
        'Praktické projekty s PostgreSQL'
FROM Subject s, Room r, Teachers t, Period p
WHERE s.name = 'Databázové systémy' 
    AND r.name = 'B-303'
    AND t.name = 'doc. Ing. Marián Šimko, PhD.'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;


-- =======================================
-- ADDITIONAL DEMO SEEDS: group, enrollments, grades, exam terms
-- These small inserts populate schedule enrollment, group membership and
-- example grades so you can test functionality by hand. They use the
-- active `Period` (where `in_progress = TRUE`).
-- =======================================

-- Create a demo student group for Year 1
INSERT INTO StudentGroup (group_id, program_id, name, year_of_study, max_capacity)
SELECT gen_random_uuid(), p.program_id, 'INF-Year1-GroupA', 1, 30
FROM Program p LIMIT 1;

-- Add the first student to the group
INSERT INTO StudentGroupMembership (group_id, student_id)
SELECT g.group_id, s.student_id
FROM StudentGroup g, Students s
WHERE g.name = 'INF-Year1-GroupA' AND s.name ILIKE 'Bc. Jana Nov%'
LIMIT 1
ON CONFLICT DO NOTHING;

-- Link a schedule unit to the demo group (if a matching unit exists)
INSERT INTO ScheduleUnitStudentGroup (schedule_unit_id, group_id)
SELECT su.schedule_unit_id, g.group_id
FROM ScheduleUnit su
JOIN Subject subj ON subj.subject_id = su.subject_id
JOIN StudentGroup g ON g.name = 'INF-Year1-GroupA'
WHERE subj.name = 'Programovanie 1' AND su.day_of_week = 'Monday'
LIMIT 1
ON CONFLICT DO NOTHING;

-- Assign a specific student directly to that schedule unit (individual assignment)
INSERT INTO ScheduleUnitStudent (schedule_unit_id, student_id)
SELECT su.schedule_unit_id, s.student_id
FROM ScheduleUnit su, Students s
WHERE s.name ILIKE 'Bc. Jana Nov%' AND su.subject_id = (SELECT subject_id FROM Subject WHERE name = 'Programovanie 1' LIMIT 1)
LIMIT 1
ON CONFLICT DO NOTHING;

-- Create a schedule unit enrollment (student enrolled to a specific unit for the active period)
INSERT INTO ScheduleUnitEnrollment (enrollment_id, student_id, schedule_unit_id, period_id)
SELECT gen_random_uuid(), s.student_id, su.schedule_unit_id, p.period_id
FROM Students s, ScheduleUnit su, Period p
WHERE s.name ILIKE 'Bc. Jana Nov%' AND su.subject_id = (SELECT subject_id FROM Subject WHERE name = 'Programovanie 1' LIMIT 1)
    AND p.in_progress = TRUE
LIMIT 1
ON CONFLICT DO NOTHING;

-- Add a sample grade record for the student in Programovanie 1 for the active period
INSERT INTO SubjectGrade (grade_id, subject_id, student_id, teacher_id, period_id, zapocet_points, zapocet_date, exam_points, exam_date, final_points, final_grade)
SELECT gen_random_uuid(), subj.subject_id, s.student_id, t.teacher_id, p.period_id, 38, CURRENT_DATE, 55, CURRENT_DATE, 93, 'A'
FROM Subject subj, Students s, Teachers t, Period p
WHERE subj.name = 'Programovanie 1' AND s.name ILIKE 'Bc. Jana Nov%' AND t.name = 'prof. Ing. Jaroslav Porubän, PhD.' AND p.in_progress = TRUE
LIMIT 1
ON CONFLICT DO NOTHING;

-- Create a sample final exam term and enroll the student into it
INSERT INTO FinalExamTerm (term_id, subject_id, teacher_id, period_id, room_id, exam_date, start_time, end_time, capacity, is_active)
SELECT gen_random_uuid(), subj.subject_id, t.teacher_id, p.period_id, r.room_id, '2025-12-01'::date, '09:00'::time, '11:00'::time, 30, TRUE
FROM Subject subj, Teachers t, Room r, Period p
WHERE subj.name = 'Programovanie 1' AND t.name = 'prof. Ing. Jaroslav Porubän, PhD.' AND r.name = 'A-105' AND p.in_progress = TRUE
LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO FinalExamTermEnrollment (enrollment_id, term_id, student_id)
SELECT gen_random_uuid(), ft.term_id, s.student_id
FROM FinalExamTerm ft, Students s
WHERE s.name ILIKE 'Bc. Jana Nov%' AND ft.subject_id = (SELECT subject_id FROM Subject WHERE name = 'Programovanie 1' LIMIT 1)
LIMIT 1
ON CONFLICT DO NOTHING;

-- Create a YearEnrollment demo row for the student (confirm moving to next year)
-- include approval columns (NULL for sample data)
INSERT INTO YearEnrollment (enrollment_id, student_id, period_id, academic_year, target_year_of_study, target_semester, status, approved_by, approved_at)
SELECT gen_random_uuid(), s.student_id, p.period_id, p.academic_year, 1, 'Winter', 'confirmed', NULL::uuid, NULL::timestamp
FROM Students s, Period p
WHERE s.name ILIKE 'Bc. Jana Nov%' AND p.in_progress = TRUE
LIMIT 1
ON CONFLICT DO NOTHING;

INSERT INTO SubjectStudent (subject_id, student_id, period_id, approved_by, approved_at)
SELECT s.subject_id, st.student_id, p.period_id, NULL::uuid, NULL::timestamp
FROM Subject s, Students st, Period p
WHERE s.name = 'Programovanie 1' AND st.name = 'Bc. Jana Nováková'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectStudent (subject_id, student_id, period_id, approved_by, approved_at)
SELECT s.subject_id, st.student_id, p.period_id, NULL::uuid, NULL::timestamp
FROM Subject s, Students st, Period p
WHERE s.name = 'Diskrétna matematika' AND st.name = 'Bc. Jana Nováková'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectStudent (subject_id, student_id, period_id, approved_by, approved_at)
SELECT s.subject_id, st.student_id, p.period_id, NULL::uuid, NULL::timestamp
FROM Subject s, Students st, Period p
WHERE s.name = 'Programovanie 1' AND st.name = 'Bc. Peter Horváth'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectStudent (subject_id, student_id, period_id, approved_by, approved_at)
SELECT s.subject_id, st.student_id, p.period_id, NULL::uuid, NULL::timestamp
FROM Subject s, Students st, Period p
WHERE s.name = 'Diskrétna matematika' AND st.name = 'Bc. Peter Horváth'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectStudent (subject_id, student_id, period_id, approved_by, approved_at)
SELECT s.subject_id, st.student_id, p.period_id, NULL::uuid, NULL::timestamp
FROM Subject s, Students st, Period p
WHERE s.name = 'Programovanie 1' AND st.name = 'Bc. Zuzana Malá'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectStudent (subject_id, student_id, period_id, approved_by, approved_at)
SELECT s.subject_id, st.student_id, p.period_id, NULL::uuid, NULL::timestamp
FROM Subject s, Students st, Period p
WHERE s.name = 'Diskrétna matematika' AND st.name = 'Bc. Zuzana Malá'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectStudent (subject_id, student_id, period_id, approved_by, approved_at)
SELECT s.subject_id, st.student_id, p.period_id, NULL::uuid, NULL::timestamp
FROM Subject s, Students st, Period p
WHERE s.name = 'Programovanie 1' AND st.name = 'Bc. Tomáš Veselý'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectStudent (subject_id, student_id, period_id, approved_by, approved_at)
SELECT s.subject_id, st.student_id, p.period_id, NULL::uuid, NULL::timestamp
FROM Subject s, Students st, Period p
WHERE s.name = 'Programovanie 1' AND st.name = 'Bc. Lucia Krajčírová'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectStudent (subject_id, student_id, period_id, approved_by, approved_at)
SELECT s.subject_id, st.student_id, p.period_id, NULL::uuid, NULL::timestamp
FROM Subject s, Students st, Period p
WHERE s.name = 'Diskrétna matematika' AND st.name = 'Bc. Róbert Varga'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectStudent (subject_id, student_id, period_id, approved_by, approved_at)
SELECT s.subject_id, st.student_id, p.period_id, NULL::uuid, NULL::timestamp
FROM Subject s, Students st, Period p
WHERE s.name = 'Diskrétna matematika' AND st.name = 'Bc. Michaela Slováková'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectStudent (subject_id, student_id, period_id, approved_by, approved_at)
SELECT s.subject_id, st.student_id, p.period_id, NULL::uuid, NULL::timestamp
FROM Subject s, Students st, Period p
WHERE s.name = 'Programovanie 2' AND st.name = 'Bc. Adam Novák'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectStudent (subject_id, student_id, period_id, approved_by, approved_at)
SELECT s.subject_id, st.student_id, p.period_id, NULL::uuid, NULL::timestamp
FROM Subject s, Students st, Period p
WHERE s.name = 'Dátové štruktúry' AND st.name = 'Bc. Adam Novák'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectStudent (subject_id, student_id, period_id, approved_by, approved_at)
SELECT s.subject_id, st.student_id, p.period_id, NULL::uuid, NULL::timestamp
FROM Subject s, Students st, Period p
WHERE s.name = 'Programovanie 2' AND st.name = 'Bc. Eva Kováčová'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectStudent (subject_id, student_id, period_id, approved_by, approved_at)
SELECT s.subject_id, st.student_id, p.period_id, NULL::uuid, NULL::timestamp
FROM Subject s, Students st, Period p
WHERE s.name = 'Dátové štruktúry' AND st.name = 'Bc. Eva Kováčová'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectStudent (subject_id, student_id, period_id, approved_by, approved_at)
SELECT s.subject_id, st.student_id, p.period_id, NULL::uuid, NULL::timestamp
FROM Subject s, Students st, Period p
WHERE s.name = 'Programovanie 2' AND st.name = 'Bc. Filip Balog'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

INSERT INTO SubjectStudent (subject_id, student_id, period_id, approved_by, approved_at)
SELECT s.subject_id, st.student_id, p.period_id, NULL::uuid, NULL::timestamp
FROM Subject s, Students st, Period p
WHERE s.name = 'Dátové štruktúry' AND st.name = 'Bc. Filip Balog'
    AND p.semester = s.semester AND p.in_progress = TRUE
LIMIT 1;

-- 🎓 Note: Year 2 students (Martin Kováč, Simona Tóthová) are not enrolled yet
-- They would need Year 2 subjects to be created first

-- =======================================
-- INSERT ACTUALITIES
-- =======================================
INSERT INTO Actuality (actuality_id, title, content, target, date_published)
VALUES
    (gen_random_uuid(), 
     'Začiatok zimného semestra', 
     'Zimný semester akademického roka 2025/2026 začína 18. septembra 2025. Všetci študenti sa musia zaregistrovať do predmetov do 15. septembra.',
     'both',
     '2025-09-01'),
    
    (gen_random_uuid(), 
     'Skúškové obdobie', 
     'Skúškové obdobie zimného semestra bude prebiehať od 15. januára do 15. februára 2026. Registrácia na skúšky začína 20. decembra 2025.',
     'student',
     '2025-11-01'),
    
    (gen_random_uuid(), 
     'Školenie pre pedagógov', 
     'Dňa 10. novembra 2025 sa uskutoční povinné školenie pre všetkých pedagógov na tému "Moderné metódy výučby". Začiatok o 14:00 v miestnosti A-301.',
     'teacher',
     '2025-11-03');

-- =======================================
-- INSERT SYSTEM UPDATES
-- =======================================
INSERT INTO SystemUpdate (update_id, version, description, date_released)
VALUES
    (gen_random_uuid(), 
     '1.0.0', 
     'Prvá verzia systému TUKE Portál s kompletnou správou používateľov, harmonogramov, predmetov a študijných programov. Implementovaná autentifikácia a základná administrácia.',
     '2025-01-15'),
    
    (gen_random_uuid(), 
     '1.1.0', 
     'Pridané rozšírené možnosti správy miestností vrátane zobrazenia harmonogramu. Vylepšený dizajn dashboardu a pridané modálne okná pre prehľadnejšie zobrazenie informácií o programoch.',
     '2025-10-20'),
    
    (gen_random_uuid(), 
     '1.2.0', 
     'Implementovaná správa aktualít a systémových aktualizácií. Pridaná možnosť cielenia oznámení pre študentov, učiteľov alebo obidve skupiny. Nový tab-based interface pre systémové nastavenia.',
     '2025-11-03');

-- =======================================
-- 📊 STUDENT GROUP DISTRIBUTION DEMO
-- =======================================
-- When you run auto-create groups for Year 1, the system will create separate groups based on subject enrollments:
--
-- 📚 YEAR 1 WINTER SEMESTER:
--   Group A (3 students) - Enrolled in BOTH: [Programovanie 1 + Diskrétna matematika]
--     • Bc. Jana Nováková
--     • Bc. Peter Horváth
--     • Bc. Zuzana Malá
--
--   Group B (2 students) - Enrolled in ONLY: [Programovanie 1]
--     • Bc. Tomáš Veselý
--     • Bc. Lucia Krajčírová
--
--   Group C (2 students) - Enrolled in ONLY: [Diskrétna matematika]
--     • Bc. Róbert Varga
--     • Bc. Michaela Slováková
--
-- ☀️ YEAR 1 SUMMER SEMESTER:
--   Group D (3 students) - Enrolled in BOTH: [Programovanie 2 + Dátové štruktúry]
--     • Bc. Adam Novák
--     • Bc. Eva Kováčová
--     • Bc. Filip Balog
--
-- 🎓 YEAR 2 WINTER SEMESTER:
--   (No groups created yet - students not enrolled in any subjects)
--     • Bc. Martin Kováč
--     • Bc. Simona Tóthová
--
-- This demonstrates how students are grouped by:
--   1. Same program (Informatika)
--   2. Same year of study (1 or 2)
--   3. Same semester (Winter or Summer)
--   4. Same subject enrollment combination
--
-- Students in the same group will attend schedule units together!

-- =======================================
-- INSERT THESIS (ZÁVEREČNÉ PRÁCE)
-- =======================================

-- Thesis 1: Assigned to Jana Nováková (Bachelor thesis)
INSERT INTO Thesis (
    thesis_id, title, type, description, instructions,
    supervisor_id, consultant_id, opponent_id,
    faculty_id, department, primary_lang, secondary_lang,
    status, created_at, assigned_at, deadline,
    keywords, abstract
)
SELECT 
    gen_random_uuid(),
    'Platforma KODIN - Návrh databázy a sady úloh',
    'Bakalárska práca',
    'Cieľom práce je navrhnúť a nasadiť databázu pre platformu KODIN, vrátane sady úloh a dokumentácie.',
    '1. Analyzovať dostupné databázové technológie. 2. Navrhnúť databázu. 3. Nasadiť riešenie. 4. Optimalizovať výkon. 5. Vytvoriť dokumentáciu.',
    t1.teacher_id,  -- prof. Ing. Jaroslav Porubän, PhD. (supervisor)
    t2.teacher_id,  -- doc. Ing. Katarína Košická, PhD. (consultant)
    t3.teacher_id,  -- doc. Ing. Marián Šimko, PhD. (opponent)
    f.faculty_id,
    'Katedra počítačov a informatiky (KPI)',
    'SK',
    'EN',
    'Assigned',
    '2024-09-10',
    '2024-09-15',
    '2025-06-15',
    'databáza, KODIN, PostgreSQL, optimalizácia',
    'Táto práca sa zaoberá návrhom a implementáciou databázového systému pre vzdelávaciu platformu KODIN.'
FROM Teachers t1, Teachers t2, Teachers t3, Faculty f
WHERE t1.name = 'prof. Ing. Jaroslav Porubän, PhD.'
  AND t2.name = 'doc. Ing. Katarína Košická, PhD.'
  AND t3.name = 'doc. Ing. Marián Šimko, PhD.'
  AND f.abbreviation = 'FEI'
LIMIT 1;

-- Assign student to Thesis 1
INSERT INTO ThesisStudent (thesis_id, student_id, assigned_at, is_primary)
SELECT t.thesis_id, s.student_id, '2024-09-15', TRUE
FROM Thesis t, Students s
WHERE t.title = 'Platforma KODIN - Návrh databázy a sady úloh'
  AND s.name = 'Bc. Jana Nováková'
LIMIT 1;

-- Thesis 2: Available (not assigned yet)
INSERT INTO Thesis (
    thesis_id, title, type, description, instructions,
    supervisor_id, consultant_id, faculty_id, department,
    primary_lang, secondary_lang, status, created_at, deadline
)
SELECT 
    gen_random_uuid(),
    'Integrácia AI asistenta do vzdelávacích systémov',
    'Diplomová práca',
    'Analýza možností využitia AI asistenta v univerzitných platformách na zlepšenie výučby.',
    '1. Preskúmať technológie GPT. 2. Navrhnúť architektúru integrácie. 3. Implementovať MVP asistenta.',
    t1.teacher_id,  -- Ing. Peter Vanát, PhD. (supervisor)
    t2.teacher_id,  -- doc. Ing. Katarína Košická, PhD. (consultant)
    f.faculty_id,
    'Katedra počítačov a informatiky (KPI)',
    'SK',
    'EN',
    'Available',
    '2024-09-20',
    '2026-05-30'
FROM Teachers t1, Teachers t2, Faculty f
WHERE t1.name = 'Ing. Peter Vanát, PhD.'
  AND t2.name = 'doc. Ing. Katarína Košická, PhD.'
  AND f.abbreviation = 'FEI'
LIMIT 1;

-- Thesis 3: Machine Learning thesis (Available)
INSERT INTO Thesis (
    thesis_id, title, subtitle, type, description, instructions,
    supervisor_id, opponent_id, faculty_id, department,
    primary_lang, secondary_lang, status, created_at
)
SELECT 
    gen_random_uuid(),
    'Analýza sentimentu v sociálnych sieťach',
    'Využitie metód strojového učenia',
    'Bakalárska práca',
    'Práca sa zameriava na analýzu sentimentu v textových dátach zo sociálnych sietí pomocou moderných metód strojového učenia.',
    '1. Zber dát zo sociálnych sietí. 2. Predspracovanie textu. 3. Trénovanie modelov. 4. Vyhodnotenie výsledkov.',
    t1.teacher_id,  -- doc. Ing. Katarína Košická, PhD. (supervisor)
    t2.teacher_id,  -- doc. Ing. Marián Šimko, PhD. (opponent)
    f.faculty_id,
    'Katedra počítačov a informatiky (KPI)',
    'SK',
    'EN',
    'Available',
    '2024-10-01'
FROM Teachers t1, Teachers t2, Faculty f
WHERE t1.name = 'doc. Ing. Katarína Košická, PhD.'
  AND t2.name = 'doc. Ing. Marián Šimko, PhD.'
  AND f.abbreviation = 'FEI'
LIMIT 1;

-- Thesis 4: Web development thesis (Available)
INSERT INTO Thesis (
    thesis_id, title, type, description, instructions,
    supervisor_id, consultant_id, faculty_id, department,
    primary_lang, secondary_lang, status, created_at
)
SELECT 
    gen_random_uuid(),
    'Moderná webová aplikácia pre správu projektov',
    'Diplomová práca',
    'Návrh a implementácia webovej aplikácie pre riadenie projektov s využitím React a Spring Boot.',
    '1. Analýza požiadaviek. 2. Návrh architektúry. 3. Implementácia frontend a backend. 4. Testovanie. 5. Nasadenie.',
    t1.teacher_id,  -- prof. Ing. Jaroslav Porubän, PhD. (supervisor)
    t2.teacher_id,  -- Ing. Peter Vanát, PhD. (consultant)
    f.faculty_id,
    'Katedra počítačov a informatiky (KPI)',
    'EN',
    'SK',
    'Available',
    '2024-08-15'
FROM Teachers t1, Teachers t2, Faculty f
WHERE t1.name = 'prof. Ing. Jaroslav Porubän, PhD.'
  AND t2.name = 'Ing. Peter Vanát, PhD.'
  AND f.abbreviation = 'FEI'
LIMIT 1;

-- Thesis 5: Cybersecurity thesis (Assigned to group)
INSERT INTO Thesis (
    thesis_id, title, type, description, instructions,
    supervisor_id, consultant_id, opponent_id, faculty_id, department,
    primary_lang, secondary_lang, status, created_at, assigned_at, deadline
)
SELECT 
    gen_random_uuid(),
    'Bezpečnostná analýza IoT zariadení',
    'Bakalárska práca',
    'Identifikácia a analýza bezpečnostných zraniteľností v zariadeniach internetu vecí.',
    '1. Štúdium IoT protokolov. 2. Testovanie zariadení. 3. Identifikácia zraniteľností. 4. Návrh riešení.',
    t1.teacher_id,  -- Ing. Alena Bieliková, PhD. (supervisor)
    t2.teacher_id,  -- Ing. Peter Vanát, PhD. (consultant)
    t3.teacher_id,  -- doc. Ing. Marián Šimko, PhD. (opponent)
    f.faculty_id,
    'Katedra počítačov a informatiky (KPI)',
    'SK',
    'EN',
    'In Progress',
    '2024-07-10',
    '2024-08-01',
    '2025-05-20'
FROM Teachers t1, Teachers t2, Teachers t3, Faculty f
WHERE t1.name = 'Ing. Alena Bieliková, PhD.'
  AND t2.name = 'Ing. Peter Vanát, PhD.'
  AND t3.name = 'doc. Ing. Marián Šimko, PhD.'
  AND f.abbreviation = 'FEI'
LIMIT 1;

-- Assign two students to Thesis 5 (group work)
INSERT INTO ThesisStudent (thesis_id, student_id, assigned_at, is_primary, role)
SELECT t.thesis_id, s.student_id, '2024-08-01', TRUE, 'Author'
FROM Thesis t, Students s
WHERE t.title = 'Bezpečnostná analýza IoT zariadení'
  AND s.name = 'Bc. Adam Novák'
LIMIT 1;

INSERT INTO ThesisStudent (thesis_id, student_id, assigned_at, is_primary, role)
SELECT t.thesis_id, s.student_id, '2024-08-01', FALSE, 'Co-Author'
FROM Thesis t, Students s
WHERE t.title = 'Bezpečnostná analýza IoT zariadení'
  AND s.name = 'Bc. Eva Kováčová'
LIMIT 1;


