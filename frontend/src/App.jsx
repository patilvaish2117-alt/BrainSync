import React from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';

// Layouts
import AppLayout from './layouts/AppLayout';
import AuthLayout from './layouts/AuthLayout';
import AdminLayout from './layouts/AdminLayout';

// Public & Student Pages
import LandingPage from './pages/LandingPage';
import LoginPage from './pages/LoginPage';
import RegisterPage from './pages/RegisterPage';
import DashboardPage from './pages/DashboardPage';
import GroupsExplorePage from './pages/GroupsExplorePage';
import GroupWorkspacePage from './pages/GroupWorkspacePage';
import ResourcesExplorePage from './pages/ResourcesExplorePage';
import UploadResourcePage from './pages/UploadResourcePage';
import ResourceDetailPage from './pages/ResourceDetailPage';
import ProfilePage from './pages/ProfilePage';
import SettingsPage from './pages/SettingsPage';
import NotificationsPage from './pages/NotificationsPage';
import AiAssistantPage from './pages/AiAssistantPage';
import DeveloperPortalPage from './pages/DeveloperPortalPage';

// Admin Pages
import AdminDashboardPage from './pages/admin/AdminDashboardPage';
import AdminUsersPage from './pages/admin/AdminUsersPage';
import AdminReportsPage from './pages/admin/AdminReportsPage';
import AdminAuditLogsPage from './pages/admin/AdminAuditLogsPage';

// 404 & Error Boundary
import NotFoundPage from './pages/NotFoundPage';
import ErrorBoundary from './components/common/ErrorBoundary';

export function App() {
  return (
    <ErrorBoundary>
      <Routes>
        {/* 1. Public Marketing Landing Page */}
        <Route path="/" element={<LandingPage />} />

        {/* 2. Authentication Pages (Redirect to dashboard if logged in) */}
        <Route element={<AuthLayout />}>
          <Route path="/login" element={<LoginPage />} />
          <Route path="/register" element={<RegisterPage />} />
        </Route>

        {/* 3. Authenticated Student Workspace */}
        <Route element={<AppLayout />}>
          <Route path="/dashboard" element={<DashboardPage />} />
          <Route path="/groups" element={<GroupsExplorePage />} />
          <Route path="/groups/create" element={<Navigate to="/groups" replace />} />
          <Route path="/groups/:id" element={<GroupWorkspacePage />} />
          <Route path="/resources" element={<ResourcesExplorePage />} />
          <Route path="/resources/upload" element={<UploadResourcePage />} />
          <Route path="/resources/:id" element={<ResourceDetailPage />} />
          <Route path="/profile" element={<ProfilePage />} />
          <Route path="/profile/:id" element={<ProfilePage />} />
          <Route path="/settings" element={<SettingsPage />} />
          <Route path="/notifications" element={<NotificationsPage />} />
          <Route path="/ai-assistant" element={<AiAssistantPage />} />
          <Route path="/developer" element={<DeveloperPortalPage />} />
        </Route>

        {/* 4. Dedicated Administrator Console (Restricted to admin role) */}
        <Route element={<AdminLayout />}>
          <Route path="/admin" element={<AdminDashboardPage />} />
          <Route path="/admin/users" element={<AdminUsersPage />} />
          <Route path="/admin/reports" element={<AdminReportsPage />} />
          <Route path="/admin/audit-logs" element={<AdminAuditLogsPage />} />
        </Route>

        {/* 5. Fallback 404 Route */}
        <Route path="*" element={<NotFoundPage />} />
      </Routes>
    </ErrorBoundary>
  );
}

export default App;
