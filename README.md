# TESTOVANIE

## Ako spustiť projekt

Pre spustenie projektu je potrebné stiahnuť **Docker Desktop** z oficiálnej stránky:
[https://www.docker.com/](https://www.docker.com/)
Po stiahnutí ho nainštalujte a spustite – to je jediná požiadavka na fungovanie projektu.

Po zapnutí Dockeru stačí otvoriť **CMD** (terminál), prejsť do priečinka:

```
PSI/artifacts/app
```

a spustiť príkaz:

```
docker-compose up --build -d
```

Tým sa spustia kontajnery, v ktorých sa všetko automaticky nainštaluje a načíta. Ak v termináli uvidíte nasledovné, projekt bol úspešne spustený:

```
[+] Running 6/6
 ✔ mais-db:latest            Built                     0.0s 
 ✔ mais-backend:latest       Built                     0.0s 
 ✔ mais-frontend:latest      Built                     0.0s 
 ✔ Container app-db-1        Started                   1.0s 
 ✔ Container app-backend-1   Started                   1.1s 
 ✔ Container app-frontend-1  Started                   1.3s
```

Následne stačí otvoriť internetový prehliadač a zadať adresu:

```
http://localhost:5173/
```

Tým sa presuniete priamo na domovskú stránku systému.

---

## Prihlasovanie a používateľské roly

V systéme existujú **tri hlavné roly** – admin, učiteľ a študent. Každá rola má vytvorených niekoľko mock používateľov. Pattern prihlasovacích údajov je v rámci rolí rovnaký.

* **Študent:** `student01@student.tuke.sk`, heslo: `student`
* **Učiteľ:** `teacher01@tuke.sk`, heslo: `teacher`
* **Admin:** `admin01@tuke.sk`, heslo: `admin`

Meníte iba číslo v prvej polovici e-mailu (napr. `student02@student.tuke.sk`, `teacher03@tuke.sk` atď.), pričom heslo zostáva stále rovnaké podľa roly.

---

## Študent – čo môžete testovať

Ako študent môžete prechádzať všetky sekcie v hornom paneli (headeri). Patrí sem napríklad:

* zápisy
* rozvrh
* známky
* skúšky
* financie
* ubytovanie
* dokumenty
* záverečné práce

Zápisy fungujú podobne ako na TUKE – v jednom čase môže byť aktívny iba jeden zápis. Rovnako pri vytvorení rozvrhu sa zmena zobrazí až **po potvrdení adminom**. Dokumenty, financie a ubytovanie sú pripravené iba na ukážku – načítavajú údaje z databázy, ale neobsahujú reálnu administráciu. Záverečné práce sú z pohľadu študenta prevažne informatívne, plná funkcionalita je implementovaná hlavne pre učiteľa.

---

## Učiteľ – testovateľné časti

V rámci učiteľa je možné prejsť jednotlivé časti headeru, a to:

* kurzy
* rozvrh
* vytvorenie skúškového termínu
* hodnotenie študentov známkami v aktívnom semestri
* záverečné práce – vytvorenie práce a jej priradenie konkrétnemu študentovi

---

## Admin – testovanie administrácie systému

Admin má najširší rozsah možností. Môže spravovať:

* študentov
* fakulty
* študijné programy
* semestri a zápisy
* aktuality
* kurzy
* miestnosti
* rozvrhové jednotky (tie sa viažu na konkrétne miestnosti)

Je možné vytvárať nové záznamy, upravovať existujúce alebo aktivovať nový semester spolu s novými zápismi.

**Neodporúča sa vymazávať väčšie entity** ako fakulty alebo študijné programy – sú naviazané na ďalšie údaje (predmety, študenti, rozvrhy) a môže dôjsť k poškodeniu databázy.

---




# 🎓 University Information System (UIS)

---

## 1️⃣ Stakeholders

1. **Students**
2. **Faculty / Professors**
3. **Administrative Staff**
4. **System Administrators**
5. **University Management**

---

## 2️⃣ Structured Requirements Document (Expanded)

### 2.1 Functional Requirements

#### 2.1.1 Student Management

**Goal:** Manage all information related to students throughout their academic lifecycle.
**Description:**
The system must allow creation, modification, and retrieval of student profiles containing personal, academic, and accommodation information. Students can register for courses, view grades, and track their academic progress.
**Key Requirements:**

* Maintain detailed student profiles (personal details, student ID, study program, contact info).
* Enable online registration and re-enrollment each semester.
* Allow students to view enrolled courses, grades, and financial status.
* Support generation of official documents (transcripts, study confirmations).
  **Expected Outcome:** Accurate, centralized student information accessible by authorized users.

---

#### 2.1.2 Course and Program Management

**Goal:** Provide a structured environment for managing courses, schedules, and academic programs.
**Description:**
Administrators and faculty can define courses, assign instructors, and plan timetables. Students can browse and register for available courses based on prerequisites and capacity.
**Key Requirements:**

* Maintain a course catalog (course code, title, credits, prerequisites, description).
* Support semester scheduling (rooms, instructors, time slots).
* Handle course capacities and prerequisites during registration.
* Allow faculty to upload materials or links (optional future feature).
  **Expected Outcome:** A consistent and well-structured course management system ensuring correct enrollment and scheduling.

---

#### 2.1.3 Faculty and Staff Management

**Goal:** Enable management of faculty information and academic responsibilities.
**Description:**
Faculty members are associated with specific courses and have access to student rosters, grading tools, and supervision features for final works.
**Key Requirements:**

* Manage faculty profiles (name, position, department, contact info).
* Assign faculty to courses each semester.
* Allow faculty to input, edit, and finalize student grades.
* Enable supervision of students’ theses and projects.
  **Expected Outcome:** Simplified administration of teaching responsibilities and academic evaluation.

---

#### 2.1.4 Final Work (Bachelor’s / Master’s Thesis) Management

**Goal:** Digitally manage the entire process of final work creation, submission, and evaluation.
**Description:**
The system allows students to propose or select topics, supervisors to monitor progress, and administrators to handle submission and grading workflows.
**Key Requirements:**

* Store thesis topics and assign them to students.
* Assign supervisors and reviewers.
* Enable students to upload proposal drafts and final versions.
* Allow supervisors to review, comment, and assign grades.
* Archive graded final works for future access.
  **Expected Outcome:** A transparent, trackable, and paperless thesis management process.

---

#### 2.1.5 Accommodation Management

**Goal:** Manage student dormitory requests, allocations, and payments.
**Description:**
Students can apply for housing online, view availability, and pay accommodation fees. Administrators handle room allocations and maintenance requests.
**Key Requirements:**

* Accept and track student accommodation requests.
* Check room availability and assign rooms based on criteria (e.g., priority, distance).
* Generate accommodation contracts and invoices.
* Record maintenance reports submitted by students.
  **Expected Outcome:** Efficient and transparent student housing management integrated with financial operations.

---

#### 2.1.6 Finance and Billing

**Goal:** Manage university-related financial transactions, including tuition and accommodation fees.
**Description:**
The system must automate invoice generation, payment tracking, and financial reporting, while ensuring data integrity and security.
**Key Requirements:**

* Generate tuition and accommodation invoices automatically.
* Track payment status (paid/unpaid/overdue).
* Integrate with payment gateways for online payments.
* Support scholarships, financial aid, and partial payments.
* Provide financial reports for administrators.
  **Expected Outcome:** Transparent and automated financial management with minimal manual intervention.

---

#### 2.1.7 Authentication and Security

**Goal:** Ensure that only authorized users can access the system and that all data is protected.
**Description:**
The system should provide secure authentication, role-based authorization, and comply with privacy regulations.
**Key Requirements:**

* Implement authentication using credentials or single sign-on (SSO).
* Apply role-based access control (student, faculty, admin, accommodation manager).
* Use encrypted communication (HTTPS, SSL/TLS).
* Store passwords securely (hashed and salted).
* Provide session timeout and activity logs.
  **Expected Outcome:** A secure platform compliant with academic data protection standards.

---

### 2.2 Non-Functional Requirements

#### 2.2.1 Performance

* System should respond to user requests within 3 seconds under normal load.
* Must support at least 5,000 concurrent users during peak registration periods.

#### 2.2.2 Availability

* System uptime target: 99.5%.
* Scheduled maintenance allowed only during non-peak hours.

#### 2.2.3 Scalability

* The system should allow future expansion (e.g., integration with LMS, research databases, library systems).
* Modular design for easy addition of new features (e.g., internship management).

#### 2.2.4 Usability

* Intuitive user interface accessible to non-technical users.
* Responsive design for mobile and tablet devices.
* Accessibility compliance (WCAG 2.1 recommended).

#### 2.2.5 Security

* Data encrypted both in transit and at rest.
* Multi-level access control and audit trails for sensitive operations.
* Compliance with GDPR and institutional privacy policies.

#### 2.2.6 Maintainability

* Modular code architecture enabling independent updates.
* Logging and monitoring system for error detection.
* Clear documentation for developers and administrators.

#### 2.2.7 Interoperability

* APIs (REST/GraphQL) for integration with external systems (e.g., Outlook, Moodle, payment gateways).
* Standardized data formats (JSON, CSV, XML exports).

---

## 3️⃣ System Modules

---

### 3.1 🔐 Authentication & Authorization Module

**Purpose:** Ensure secure user access and management of roles and permissions.

**Core Functions:**

* Secure login/logout with session management.
* Single Sign-On (SSO) integration with university accounts (LDAP, OAuth2).
* Role-based access control (Student, Faculty, Administrator, Accommodation Manager).
* Password recovery and 2FA (optional).
* Session timeout and audit logging.

**Interfaces:**

* REST API for authentication tokens.
* Integration hooks with all other modules for permission verification.

**Data Entities:**

* `User` (id, username, email, role, status).
* `Role` (id, name, permissions).
* `Session` (token, expiry).

---

### 3.2 🧑‍🎓 Student Management Module

**Purpose:** Manage all aspects of a student’s academic lifecycle.

**Core Functions:**

* Student profile creation, update, and archival.
* Academic program tracking (credits, GPA, standing).
* Course enrollment and re-registration each semester.
* Grade viewing, transcript generation, and financial status display.
* Integration with billing and accommodation modules.

**Data Entities:**

* `StudentProfile` (personal info, academic info).
* `Enrollment` (student, course, semester, status).
* `Transcript` (grades, GPA, credits).

---

### 3.3 📚 Course & Program Management Module

**Purpose:** Administer all courses, timetables, and program structures.

**Core Functions:**

* Maintain course catalog (code, name, ECTS, prerequisites, syllabus).
* Define academic programs and course structures.
* Manage semester schedules (rooms, instructors, time slots).
* Monitor course capacity and waitlist management.
* Faculty assignment and timetable generation.

**Data Entities:**

* `Course`, `Program`, `Schedule`, `InstructorAssignment`.

**Integration:**

* Linked with Student Management (for enrollment).
* Linked with Faculty Portal (for grading & materials).

---

### 3.4 👩‍🏫 Faculty & Staff Management Module

**Purpose:** Manage faculty information, teaching duties, and academic evaluations.

**Core Functions:**

* Maintain faculty and staff profiles (position, department, contact).
* Assign teaching and supervision responsibilities.
* Provide grade entry interface.
* View student performance and submit evaluations.
* Generate teaching load reports.

**Data Entities:**

* `FacultyProfile`, `TeachingAssignment`, `GradeEntry`.

**Integration:**

* Course Management (assign courses).
* Final Work Management (supervision & evaluation).

---

### 3.5 📑 Final Work Management Module

**Purpose:** Manage bachelor’s and master’s thesis processes digitally.

**Core Functions:**

* Topic proposal (by students or supervisors).
* Supervisor and reviewer assignment.
* File upload system for proposals and final submissions.
* Review, feedback, and grading workflow.
* Digital archive of all completed final works.

**Workflow Stages:**

1. Topic Proposal →
2. Supervisor Approval →
3. Progress Tracking →
4. Final Submission →
5. Review and Grading →
6. Archiving.

**Integration:**

* Faculty Portal (supervisors/reviewers).
* Student Portal (submissions).
* Repository / File Storage.

---

### 3.6 🏠 Accommodation Management Module

**Purpose:** Manage dormitory applications, allocations, and payments.

**Core Functions:**

* Student housing applications and prioritization.
* Automatic or manual room allocation.
* Contract generation and electronic signing.
* Maintenance requests and issue tracking.
* Integration with billing for rent payments.

**Data Entities:**

* `Room`, `Dorm`, `AccommodationRequest`, `Contract`, `MaintenanceTicket`.

**Integration:**

* Student Portal (application & status).
* Finance & Billing (invoices, payments).

---

### 3.7 💳 Finance & Billing Module

**Purpose:** Automate financial operations for tuition and accommodation.

**Core Functions:**

* Invoice generation for tuition, housing, and penalties.
* Payment tracking and receipt issuance.
* Integration with online payment gateways.
* Support scholarships and financial aid.
* Financial reporting and analytics dashboards.

**Data Entities:**

* `Invoice`, `Payment`, `Scholarship`, `LedgerRecord`.

**Integration:**

* Student Management (display balance).
* Accommodation (rent payments).
* Admin Portal (reports).

---

### 3.8 🛠️ Administration & Analytics Module

**Purpose:** Centralized administrative operations, reporting, and configuration.

**Core Functions:**

* Admissions workflow management.
* User and system configuration (roles, permissions).
* Academic year management.
* Reporting dashboards (students, grades, finances, accommodation).
* Data export/import (CSV, JSON, XML).

**Integration:**

* Accesses all major modules for aggregated reports.

---

### 3.9 🗄️ Database & File Storage Module

**Purpose:** Central data repository and document storage.

**Components:**

* Relational database (PostgreSQL).
* Document repository for uploads (AWS S3 / local).
* Backup and restore mechanisms.
* API-based access control and data encryption.

---

### 3.10 🔗 Integration & API Gateway

**Purpose:** Enable interoperability with external systems.

**Integrations:**

* **Payment Gateways** (Stripe, PayPal, bank APIs).
* **Learning Management Systems (LMS)** (Moodle).
* **Email / Calendar Systems** (Outlook, Gmail).
* **Identity Providers** (SSO, Keycloak).

**Features:**

* REST/GraphQL API layer with authentication.
* Webhooks for real-time updates.
* API documentation via OpenAPI/Swagger.

---

## 4️⃣ Concepts and Their Relationships

1. **👩‍🎓 Student** – enrolls in courses, applies for accommodation, submits final work
2. **👨‍🏫 Faculty** – teaches courses, grades students, supervises final works
3. **👩‍💼 Administrator** – manages the system, allocates rooms, oversees payments
4. **📚 Course** – taught by faculty, taken by students
5. **📑 Final Work** – assigned to a student & supervisor, evaluated, and archived
6. **🏠 Accommodation** – dorm room assigned to a student, linked to payments

---

## 5️⃣ Processes

---

### 🧑‍🎓 **Student Lifecycle Processes**

1. Student registration and account creation
2. Semester enrollment / re-enrollment
3. Course search and selection
4. Course registration and drop/add
5. Viewing class schedule and timetable
6. Grade viewing and GPA calculation
7. Transcript and study confirmation generation
8. Requesting official documents (certificates, ID reissue)
9. Academic status change (leave of absence, withdrawal, reinstatement)
10. Graduation eligibility check and confirmation

---

### 📚 **Course and Program Management Processes**

11. Course creation and catalog update
12. Program structure definition and revision
13. Course scheduling (time slots, rooms, instructors)
14. Course capacity management and waitlisting
15. Instructor assignment
16. Course material upload (syllabus, references)
17. Midterm and final grade submission
18. Course evaluation by students
19. Curriculum performance analysis and reporting

---

### 👩‍🏫 **Faculty and Staff Processes**

20. Faculty profile creation and update
21. Course teaching assignment confirmation
22. Grade entry and verification
23. Student performance monitoring
24. Thesis supervision and approval
25. Teaching workload report generation
26. Faculty feedback submission and annual review

---

### 📑 **Final Work (Thesis) Processes**

27. Topic proposal and supervisor assignment
28. Thesis registration and approval
29. Progress tracking and milestone submission
30. Final work upload and plagiarism check
31. Review and grading by supervisor/reviewer
32. Thesis defense scheduling
33. Final grading and archiving

---

### 🏠 **Accommodation Processes**

34. Dormitory application submission
35. Priority evaluation and waiting list management
36. Room allocation and reassignment
37. Contract generation and electronic signing
38. Rent invoice issuance and payment tracking
39. Maintenance request submission and resolution
40. Check-in and check-out management

---

### 💳 **Finance and Billing Processes**

41. Tuition fee calculation and invoice generation
42. Payment tracking and confirmation
43. Scholarship and financial aid application
44. Refund processing
45. Overdue payment notification and penalty calculation
46. Financial reporting and audit preparation

---

### 🔐 **Authentication & Security Processes**

47. User login, logout, and session management
48. Password reset and recovery
49. Role-based access validation
50. Single Sign-On (SSO) integration
51. Activity logging and audit trail review
52. Account suspension and reactivation

---

### 🧾 **Administration & Reporting Processes**

53. Admissions and onboarding management
54. Academic calendar and semester setup
55. User role and permissions management
56. Data import/export (CSV, JSON, XML)
57. System configuration and parameter setup
58. Report generation (academic, financial, accommodation)
59. Archival and backup management

---

### 🔗 **Integration & Support Processes**

60. Payment gateway synchronization
61. Learning Management System (LMS) integration
62. Email and calendar notifications (Outlook/Moodle)
63. Document upload and file versioning
64. API data exchange with external systems
65. Helpdesk ticket submission and resolution
66. System maintenance and update deployment

---

## 6️⃣ Recommended Development Process

1. **Phase 1:** Requirements Analysis & Specification *(workshops with stakeholders)*
2. **Phase 2:** Architecture Design *(database model, APIs, UI prototypes)*
3. **Phase 3:** Core System Implementation *(students, courses, authentication)*
4. **Phase 4:** Extended Modules Implementation *(accommodation, finance, final works)*
5. **Phase 5:** Testing *(unit, integration, user testing)*
6. **Phase 6:** Deployment & User Training
7. **Phase 7:** Maintenance & Support

**Recommended Methodology:**
⚡ **Agile (Scrum/Kanban – short sprints, iterative releases)**

---

## 7️⃣ Team Composition, Cost Estimate, and Timeline

### 7.1 👥 Team

* Project Manager – **1×**
* Business Analyst – **1×**
* Backend Developers – **2–3×**
* Frontend Developers – **2×**
* Database Specialist – **1×**
* QA / Testers – **2×**
* DevOps / System Admin – **1×**

### 7.2 ⏳ Timeline

* **Analysis & design:** 2–3 months
* **Implementation:** 6–8 months
* **Testing & deployment:** 2 months
  ➡ **Total: ~12 months for MVP**

### 7.3 💰 Cost Estimate (approx.)

* Small team (~10 people), European rates:

  * **€80–120k** → Basic MVP
  * **€150–250k** → Fully functional system *(incl. accommodation, finance, final works)*

---

## 8️⃣ Technology Choice

Since the system must handle academic data, authentication, finance, and document uploads — we want **scalability, security, and maintainability**.

### ✅ Recommended Stack

| Layer                | Technology                     | Justification                                                                                               |
| -------------------- | ------------------------------ | ----------------------------------------------------------------------------------------------------------- |
| **Frontend**         | **React (TypeScript)**         | Modern, component-based, fast, widely used for enterprise web portals.                                      |
| **Backend**          | **Spring Boot (Java)**         | Mature, secure, well-suited for complex academic/business logic; easy to integrate with databases and APIs. |
| **Database**         | **PostgreSQL**                 | Reliable open-source RDBMS with strong relational and JSON support; great for academic systems.             |
| **Authentication**   | **Keycloak / Spring Security** | Supports roles, SSO, and integration with university identity systems.                                      |
| **API Architecture** | **REST (OpenAPI)**             | Standardized communication; easy for integration with external systems.                                     |
| **File Storage**     | **AWS S3 / local file server** | For thesis documents and attachments.                                                                       |
| **Deployment**       | **Docker + Kubernetes**        | For scalability and containerized deployment.                                                               |
| **Build Tools**      | **Maven / Gradle**             | Standard for Java projects.                                                                                 |

---

## 🗂️ **Zoznam entít a vzťahov – University Information System (UIS)**

---

### 🏛️ 1. `Faculty`

* **Atribúty:** id, name, code, description, dean
* **Vzťahy:**

  * `Faculty` **1–M** `StudyProgram`
  * `Faculty` **1–M** `FacultyProfile` *(vyučujúci na fakulte)*

---

### 🎓 2. `StudyProgram`

* **Atribúty:** id, name, code, degreeType (enum: BC, MGR, PHD), field (napr. Informatika, Matematika), durationYears
* **Vzťahy:**

  * `StudyProgram` **M–1** `Faculty`
  * `StudyProgram` **1–M** `Course`
  * `StudyProgram` **1–M** `StudentProfile`

---

### 📘 3. `Course`

* **Atribúty:** id, code, title, description, credits, yearOfStudy, semesterType (WINTER/SUMMER), compulsory (boolean)
* **Vzťahy:**

  * `Course` **M–1** `StudyProgram`
  * `Course` **1–M** `CourseOffering`
  * `Course` **M–M** `Course` *(prerequisites)*

---

### 🗓️ 4. `CourseOffering`

* **Atribúty:** id, semester, academicYear, capacity, schedule
* **Vzťahy:**

  * `CourseOffering` **M–1** `Course`
  * `CourseOffering` **M–1** `FacultyProfile`
  * `CourseOffering` **M–M** `StudentProfile` cez `Enrollment`

---

### 🧑‍🎓 5. `StudentProfile`

* **Atribúty:** id, studentId, firstName, lastName, email, enrollmentYear, status
* **Vzťahy:**

  * `StudentProfile` **M–1** `StudyProgram`
  * `StudentProfile` **M–M** `CourseOffering` cez `Enrollment`
  * `StudentProfile` **1–1** `FinalWork`
  * `StudentProfile` **1–M** `Invoice`
  * `StudentProfile` **1–1** `AccommodationRequest`

---

### 👩‍🏫 6. `FacultyProfile`

* **Atribúty:** id, facultyId, name, department, position
* **Vzťahy:**

  * `FacultyProfile` **M–1** `Faculty`
  * `FacultyProfile` **1–M** `CourseOffering`
  * `FacultyProfile` **1–M** `ThesisTopic`
  * `FacultyProfile` **1–M** `FinalWork` *(ako supervisor)*

---

### 📑 7. `FinalWork`

* **Atribúty:** id, title, filePath, submissionDate, grade, status
* **Vzťahy:**

  * `FinalWork` **1–1** `StudentProfile`
  * `FinalWork` **M–1** `FacultyProfile` *(supervisor)*
  * `FinalWork` **1–1** `ThesisTopic`

---

### 💡 8. `ThesisTopic`

* **Atribúty:** id, title, description, available
* **Vzťahy:**

  * `ThesisTopic` **M–1** `FacultyProfile`
  * `ThesisTopic` **M–1** `StudyProgram` *(téma je priradená k programu)*
  * `ThesisTopic` **1–1** `FinalWork`

---

### 🏠 10. `Dorm`

* **Atribúty:** id, name, address, capacity
* **Vzťahy:**

  * `Dorm` **1–M** `Room`

---

### 🚪 11. `Room`

* **Atribúty:** id, roomNumber, floor, capacity, occupied
* **Vzťahy:**

  * `Room` **M–1** `Dorm`
  * `Room` **1–M** `AccommodationRequest`

---

### 🏡 12. `AccommodationRequest`

* **Atribúty:** id, requestDate, status, startDate, endDate
* **Vzťahy:**

  * `AccommodationRequest` **1–1** `StudentProfile`
  * `AccommodationRequest` **M–1** `Room`
  * `AccommodationRequest` **1–M** `MaintenanceTicket`
  * `AccommodationRequest` **1–M** `Invoice`

---

### 🧰 13. `MaintenanceTicket`

* **Atribúty:** id, title, description, status, createdAt, resolvedAt
* **Vzťahy:**

  * `MaintenanceTicket` **M–1** `AccommodationRequest`

---

### 💳 14. `Invoice`

* **Atribúty:** id, invoiceNumber, type (tuition/accommodation), amount, dueDate, status
* **Vzťahy:**

  * `Invoice` **M–1** `StudentProfile`
  * `Invoice` **1–M** `Payment`

---

### 💰 15. `Payment`

* **Atribúty:** id, amount, date, method, status, transactionId
* **Vzťahy:**

  * `Payment` **M–1** `Invoice`

---

### 🎓 16. `Scholarship`

* **Atribúty:** id, name, amount, eligibility, status
* **Vzťahy:**

  * `Scholarship` **M–M** `StudentProfile`

---

### 📊 17. `AuditLog`

* **Atribúty:** id, timestamp, userId, action, entity, details
* **Vzťahy:** none (log table)

