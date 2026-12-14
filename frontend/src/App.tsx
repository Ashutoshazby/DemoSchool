import React from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AuthProvider, useAuth } from './lib/auth';
import { LoadingSpinner } from './components/ui';

class ErrorBoundary extends React.Component<{ children: React.ReactNode }, { hasError: boolean; message: string }> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }
  static getDerivedStateFromError(error: Error) {
    return { hasError: true, message: error.message };
  }
  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center bg-slate-50 p-6">
          <div className="max-w-md rounded-xl border border-slate-200 bg-white p-6 text-center shadow-sm">
            <h2 className="text-lg font-bold text-[#0B1F3A]">Something went wrong</h2>
            <p className="mt-2 text-xs text-slate-500">{this.state.message}</p>
            <button
              onClick={() => window.location.reload()}
              className="mt-4 rounded-lg bg-[#0B1F3A] px-4 py-2 text-xs font-semibold text-white cursor-pointer"
            >
              Reload Page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}

import { PublicLayout } from './components/layout/PublicLayout';
import { ErpLayout } from './components/layout/ErpLayout';

import { HomePage } from './pages/public/HomePage';
import { AcademicsPage } from './pages/public/AcademicsPage';
import { AdmissionsPage } from './pages/public/AdmissionsPage';
import { ContactPage } from './pages/public/ContactPage';
import { LoginPage } from './pages/public/LoginPage';

import { DashboardPage } from './pages/dashboard/DashboardPage';
import { StudentsPage } from './pages/students/StudentsPage';
import { StudentProfilePage } from './pages/students/StudentProfilePage';
import { AttendancePage } from './pages/attendance/AttendancePage';
import { FeesPage } from './pages/fees/FeesPage';
import { ExamsPage } from './pages/exams/ExamsPage';
import { AcademicsManagePage } from './pages/academics/AcademicsManagePage';
import { HrPage } from './pages/hr/HrPage';
import { PayrollPage } from './pages/payroll/PayrollPage';
import { NoticesPage } from './pages/notices/NoticesPage';
import { HomeworkPage } from './pages/homework/HomeworkPage';
import { LibraryPage } from './pages/library/LibraryPage';
import { TransportPage } from './pages/transport/TransportPage';
import { AdmissionsManagePage } from './pages/admissions/AdmissionsManagePage';
import { ExpensesInventoryPage } from './pages/expenses/ExpensesInventoryPage';
import { StudentPortalPage } from './pages/portal/StudentPortalPage';
import { ParentPortalPage } from './pages/portal/ParentPortalPage';
import { TeacherPortalPage } from './pages/portal/TeacherPortalPage';
import { ReportsPage } from './pages/reports/ReportsPage';
import { SettingsPage } from './pages/settings/SettingsPage';

function ProtectedRoute({ permission, children }: { permission?: string; children: React.ReactNode }) {
  const { user, loading, hasPermission } = useAuth();
  if (loading) return <LoadingSpinner label="Verifying session..." />;
  if (!user) return <Navigate to="/login" replace />;
  if (permission && !hasPermission(permission)) {
    return (
      <div className="rounded-2xl border border-rose-200 bg-rose-50 p-8 text-center">
        <h2 className="text-lg font-bold text-rose-900">Access Restricted</h2>
        <p className="mt-1 text-sm text-rose-700">
          Your role ({user.roleDisplayName}) does not have permission ({permission}) to view this module.
        </p>
      </div>
    );
  }
  return <>{children}</>;
}

export function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <BrowserRouter>
        <Routes>
          {/* Public School Website */}
          <Route element={<PublicLayout />}>
            <Route path="/" element={<HomePage />} />
            <Route path="/academics" element={<AcademicsPage />} />
            <Route path="/admissions" element={<AdmissionsPage />} />
            <Route path="/contact" element={<ContactPage />} />
          </Route>

          <Route path="/login" element={<LoginPage />} />

          {/* Protected ERP Application */}
          <Route
            path="/erp"
            element={
              <ProtectedRoute>
                <ErpLayout />
              </ProtectedRoute>
            }
          >
            <Route index element={<Navigate to="/erp/dashboard" replace />} />
            <Route path="dashboard" element={<DashboardPage />} />
            <Route path="student-portal" element={<StudentPortalPage />} />
            <Route path="parent-portal" element={<ParentPortalPage />} />
            <Route path="teacher-portal" element={<TeacherPortalPage />} />

            <Route path="students" element={<ProtectedRoute permission="students.view"><StudentsPage /></ProtectedRoute>} />
            <Route path="students/:id" element={<ProtectedRoute permission="students.view"><StudentProfilePage /></ProtectedRoute>} />
            <Route path="attendance" element={<ProtectedRoute permission="attendance.view"><AttendancePage /></ProtectedRoute>} />
            <Route path="fees" element={<ProtectedRoute permission="fees.view"><FeesPage /></ProtectedRoute>} />
            <Route path="exams" element={<ProtectedRoute permission="exams.view"><ExamsPage /></ProtectedRoute>} />
            <Route path="academics" element={<ProtectedRoute permission="academics.view"><AcademicsManagePage /></ProtectedRoute>} />
            <Route path="hr" element={<ProtectedRoute permission="hr.view"><HrPage /></ProtectedRoute>} />
            <Route path="payroll" element={<ProtectedRoute permission="payroll.view"><PayrollPage /></ProtectedRoute>} />
            <Route path="notices" element={<ProtectedRoute permission="notices.view"><NoticesPage /></ProtectedRoute>} />
            <Route path="homework" element={<ProtectedRoute permission="homework.view"><HomeworkPage /></ProtectedRoute>} />
            <Route path="library" element={<ProtectedRoute permission="library.view"><LibraryPage /></ProtectedRoute>} />
            <Route path="transport" element={<ProtectedRoute permission="transport.view"><TransportPage /></ProtectedRoute>} />
            <Route path="admissions" element={<ProtectedRoute permission="admissions.view"><AdmissionsManagePage /></ProtectedRoute>} />
            <Route path="expenses" element={<ProtectedRoute permission="expenses.view"><ExpensesInventoryPage /></ProtectedRoute>} />
            <Route path="reports" element={<ProtectedRoute permission="reports.view"><ReportsPage /></ProtectedRoute>} />
            <Route path="settings" element={<ProtectedRoute permission="settings.view"><SettingsPage /></ProtectedRoute>} />
          </Route>

          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </BrowserRouter>
    </AuthProvider>
    </ErrorBoundary>
  );
}

export default App;
