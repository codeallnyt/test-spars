import { Routes, Route, Navigate } from 'react-router-dom';


import AppLayout from './components/layout/AppLayout';
import FocusedLayout from './components/layout/FocusedLayout';

// Pages
import LoginPage from './pages/LoginPage';
import DashboardPage from './pages/DashboardPage';
import StudentListPage from './pages/students/StudentListPage';
import StudentProfilePage from './pages/students/StudentProfilePage';
import StudentEditPage from './pages/students/StudentEditPage';
import OfferingsPage from './pages/offerings/OfferingsPage';
import ExamSetupPage from './pages/offerings/ExamSetupPage';
import MarksEntryModePage from './pages/offerings/MarksEntryModePage';
import MarksEntryStudentCardPage from './pages/offerings/MarksEntryStudentCardPage';
import MarksEntryQuestionFirstPage from './pages/offerings/MarksEntryQuestionFirstPage';
import MarksEntrySpeedPage from './pages/offerings/MarksEntrySpeedPage';
import SpreadsheetViewPage from './pages/offerings/SpreadsheetViewPage';
import COAttainmentOverviewPage from './pages/analysis/COAttainmentOverviewPage';
import COAttainmentSubjectPage from './pages/analysis/COAttainmentSubjectPage';
import StudentReportPage from './pages/reports/StudentReportPage';
import SemesterRankingPage from './pages/reports/SemesterRankingPage';
import BranchReportPage from './pages/reports/BranchReportPage';
import ProgramsPage from './pages/admin/ProgramsPage';
import SubjectsPage from './pages/admin/SubjectsPage';
import OfferingsAdminPage from './pages/admin/OfferingsAdminPage';
import UsersPage from './pages/admin/UsersPage';
import UploadPage from './pages/admin/UploadPage';
import SettingsPage from './pages/admin/SettingsPage';
import RequireAuth from './components/layout/RequireAuth';
import RequireAdmin from './components/layout/RequireAdmin';

import RequirePasswordChange from './components/layout/RequirePasswordChange';
import ChangePasswordPage from './pages/ChangePasswordPage';

// ---------------------------------------------------------------------------
// App Router
// ---------------------------------------------------------------------------
export default function App() {
  return (
    <Routes>
      {/* Public */}
      <Route path="/login" element={<LoginPage />} />

      {/* All Protected Routes */}
      <Route element={<RequireAuth />}>
        <Route element={<RequirePasswordChange />}>
          
          {/* Password Change Page */}
          <Route path="/change-password" element={<ChangePasswordPage />} />

          {/* Protected — Admin + Teacher — AppLayout */}
          <Route element={<AppLayout />}>
            <Route path="/dashboard"                             element={<DashboardPage />} />
            <Route path="/students"                              element={<StudentListPage />} />
            <Route path="/students/:id"                          element={<StudentProfilePage />} />
            <Route path="/offerings"                             element={<OfferingsPage />} />
            <Route path="/offerings/:id/setup/:component"        element={<ExamSetupPage />} />
            <Route path="/offerings/:id/marks/:component"        element={<MarksEntryModePage />} />
            <Route path="/offerings/:id/marks/:component/student-card"    element={<MarksEntryStudentCardPage />} />
            <Route path="/offerings/:id/marks/:component/question-first"  element={<MarksEntryQuestionFirstPage />} />
            <Route path="/offerings/:id/marks/:component/speed"           element={<MarksEntrySpeedPage />} />
            <Route path="/offerings/:offeringId/spreadsheet"     element={<SpreadsheetViewPage />} />
            <Route path="/analysis/co-attainment"                element={<COAttainmentOverviewPage />} />
            <Route path="/analysis/co-attainment/:offeringId"    element={<COAttainmentSubjectPage />} />
            <Route path="/reports/student/:studentId"            element={<StudentReportPage />} />
            <Route path="/reports/semester/:branchId/:semNo"     element={<SemesterRankingPage />} />
          </Route>

          {/* Admin only */}
          <Route element={<RequireAdmin />}>
            <Route element={<AppLayout />}>
              <Route path="/students/new"                         element={<StudentListPage />} />
              <Route path="/students/:id/edit"                     element={<StudentEditPage />} />
              <Route path="/reports/branch/:branchId"              element={<BranchReportPage />} />
              <Route path="/admin/programs"                        element={<ProgramsPage />} />
              <Route path="/admin/subjects"                        element={<SubjectsPage />} />
              <Route path="/admin/offerings"                       element={<OfferingsAdminPage />} />
              <Route path="/admin/users"                           element={<UsersPage />} />
              <Route path="/admin/upload"                          element={<UploadPage />} />
              <Route path="/admin/settings"                        element={<SettingsPage />} />
            </Route>
          </Route>
          
        </Route>
      </Route>

      {/* Fallbacks */}
      <Route path="/"  element={<Navigate to="/dashboard" replace />} />
      <Route path="*"  element={<Navigate to="/dashboard" replace />} />
    </Routes>
  );
}
