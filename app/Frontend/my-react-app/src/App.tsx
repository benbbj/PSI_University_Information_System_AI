import React, { type JSX } from "react";
import {
  Route,
  BrowserRouter as Router,
  Routes,
  Navigate,
} from "react-router-dom";

// === Pages ===
import { LoginPage } from "./pages/LoginPage";
import { HomePage } from "./pages/HomePage";
import { HomePageL } from "./pages/HomePageL";
import { HousingPage } from "./pages/HousingPage";
import { RegPage } from "./pages/RegPage";
import { SchedulePage } from "./pages/Schedule";
import { GradesPage } from "./pages/GradesPage";
import { DocumentsPage } from "./pages/DocumentsPage";
import { FinalThesisPage } from "./pages/FinalThesisPage";
import { TeacherDashboardPage } from "./pages/DashboardPage";
import { CoursesAndSchedulePage } from "./pages/CourseAndSchedulePage";
import { ThesisPage } from "./pages/ThesisPage";
import { TeacherProfilePage } from "./pages/TeacherProfilePage";
import { AdminHomePage } from "./pages/AdminHomePage";
import { AdminUserManagementPage } from "./pages/AdminUserManagementPage";
import { AdminCourseManagementPage } from "./pages/AdminCourseManagementPage";
import { AdminFacultyManagementPage } from "./pages/AdminFacultyManagementPage";
import { AdminSystemSettingsPage } from "./pages/AdminSystemSettingsPage";
import { AdminProgramManagementPage } from "./pages/AdminProgramManagementPage";
import { AdminStudentFormPage } from "./pages/AdminStudentFormPage";
import { AdminTeacherFormPage } from "./pages/AdminTeacherFormPage";
import { AdminCourseFormPage } from "./pages/AdminCourseFormPage";
import { AdminFacultyFormPage } from "./pages/AdminFacultyFormPage";
import { AdminProgramForm } from "./pages/AdminProgramFormPage";
import { SubjectDetailPage } from "./pages/SubjectDetailPage";
import { FinancingPage } from "./pages/FinancingPage";
import { FinalTermsPage } from "./pages/FinalTermsPage";
import { ProfilePage } from "./pages/ProfilePage";
import { AddFinalTermPage } from "./pages/AddFinalTermPage";
import { FinalTermsListPage } from "./pages/FinalTermsListPage";
import { AdminRoomManagementPage } from "./pages/AdminRoomManagementPage";
import { AdminRoomFormPage } from "./pages/AdminRoomFormPage";
import AdminRoomSchedulePage from "./pages/AdminRoomSchedulePage";
import AdminStudentGroupManagementPage from "./pages/AdminStudentGroupManagementPage";
import AdminEnrollmentManagementPage from "./pages/AdminEnrollmentManagementPage";

// === Auth ===
import { AuthProvider, useAuth } from "./AuthContextx";

// === Global styles ===
import "./styles/Global.css";


// ==============================
// Protected Route Wrapper
// ==============================
const ProtectedRoute = ({ children }: { children: JSX.Element }) => {
  const { isLoggedIn, loading } = useAuth();

  if (loading) return <div className="pageWrapper">Checking authentication...</div>;
  if (!isLoggedIn) return <Navigate to="/login" replace />;
  return children;
};


// ==============================
// Main Application Component
// ==============================
const App: React.FC = () => {
  const { isLoggedIn, user, loading } = useAuth();

  if (loading) return <div className="pageWrapper">Loading...</div>;

  const renderHomePage = () => {
    if (!isLoggedIn) return <HomePage />;
    if (user?.role === "admin") return <AdminHomePage />;
    return <HomePageL />;
  };

  return (
    <Routes>
      {/* === Public routes === */}
      <Route path="/login" element={<LoginPage />} />
      <Route path="/registration" element={<RegPage />} />

      {/* === Protected routes === */}
      <Route
        path="/"
        element={<ProtectedRoute>{renderHomePage()}</ProtectedRoute>}
      />
      <Route
        path="/housing"
        element={
          <ProtectedRoute>
            <HousingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/schedule"
        element={
          <ProtectedRoute>
            <SchedulePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/subject/:id"
        element={
          <ProtectedRoute>
            <SubjectDetailPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/grades"
        element={
          <ProtectedRoute>
            <GradesPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/finance"
        element={
          <ProtectedRoute>
            <FinancingPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/final-terms"
        element={
          <ProtectedRoute>
            <FinalTermsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/documents"
        element={
          <ProtectedRoute>
            <DocumentsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/thesis"
        element={
          <ProtectedRoute>
            <FinalThesisPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/profile"
        element={
          <ProtectedRoute>
            <ProfilePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/grading"
        element={
          <ProtectedRoute>
            <TeacherDashboardPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/thesis-management"
        element={
          <ProtectedRoute>
            <ThesisPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/courses"
        element={
          <ProtectedRoute>
            <CoursesAndSchedulePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/programs/edit/:id"
        element={
          <ProtectedRoute>
            <AdminProgramForm />
          </ProtectedRoute>
        }
      />

      <Route
        path="/teacher-profile"
        element={
          <ProtectedRoute>
            <TeacherProfilePage />
          </ProtectedRoute>
        }
      />

      {/* === Admin Routes === */}
      <Route
        path="/admin"
        element={
          <ProtectedRoute>
            <AdminHomePage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/users"
        element={
          <ProtectedRoute>
            <AdminUserManagementPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/courses"
        element={
          <ProtectedRoute>
            <AdminCourseManagementPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/faculties"
        element={
          <ProtectedRoute>
            <AdminFacultyManagementPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/faculties/add"
        element={
          <ProtectedRoute>
            <AdminFacultyFormPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/faculties/edit/:id"
        element={
          <ProtectedRoute>
            <AdminFacultyFormPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/programs"
        element={
          <ProtectedRoute>
            <AdminProgramManagementPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/settings"
        element={
          <ProtectedRoute>
            <AdminSystemSettingsPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/rooms"
        element={
          <ProtectedRoute>
            <AdminRoomManagementPage />
          </ProtectedRoute>
        }
      />

      {/* Student Group Management */}
      <Route
        path="/admin/student-groups"
        element={
          <ProtectedRoute>
            <AdminStudentGroupManagementPage />
          </ProtectedRoute>
        }
      />

      {/* Enrollment Management */}
      <Route
        path="/admin/enrollment-management"
        element={
          <ProtectedRoute>
            <AdminEnrollmentManagementPage />
          </ProtectedRoute>
        }
      />

      {/* Student Management */}
      <Route
        path="/admin/students/add"
        element={
          <ProtectedRoute>
            <AdminStudentFormPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/students/edit/:id"
        element={
          <ProtectedRoute>
            <AdminStudentFormPage />
          </ProtectedRoute>
        }
      />

      {/* Teacher Management */}
      <Route
        path="/admin/teachers/add"
        element={
          <ProtectedRoute>
            <AdminTeacherFormPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/teachers/edit/:id"
        element={
          <ProtectedRoute>
            <AdminTeacherFormPage />
          </ProtectedRoute>
        }
      />

      {/* Course, Faculty, Program, Room Forms */}
      <Route
        path="/admin/courses/add"
        element={
          <ProtectedRoute>
            <AdminCourseFormPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/courses/edit/:id"
        element={
          <ProtectedRoute>
            <AdminCourseFormPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/faculties/add"
        element={
          <ProtectedRoute>
            <AdminFacultyFormPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/programs/add"
        element={
          <ProtectedRoute>
            <AdminProgramForm />
          </ProtectedRoute>
        }
      />
      <Route
        path="/admin/rooms/new"
        element={
          <ProtectedRoute>
            <AdminRoomFormPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/rooms/edit/:id"
        element={
          <ProtectedRoute>
            <AdminRoomFormPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/rooms/add"
        element={
          <ProtectedRoute>
            <AdminRoomFormPage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/admin/rooms/:roomId/schedule"
        element={
          <ProtectedRoute>
            <AdminRoomSchedulePage />
          </ProtectedRoute>
        }
      />

      <Route
        path="/add-term/:subjectId"
        element={
          <ProtectedRoute>
            <AddFinalTermPage />
          </ProtectedRoute>
        }
      />
      <Route
        path="/final-terms/:subjectId"
        element={
          <ProtectedRoute>
            <FinalTermsListPage />
          </ProtectedRoute>
        }
      />

      {/* Default redirect for unknown routes */}
      <Route path="*" element={<Navigate to="/" />} />
    </Routes>
  );
};


// ==============================
// App Wrapper (with Router + AuthProvider)
// ==============================
const AppWrapper: React.FC = () => (
  <Router>
    <AuthProvider>
      <App />
    </AuthProvider>
  </Router>
);

export default AppWrapper;
