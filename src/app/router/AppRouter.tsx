import { Suspense, lazy } from 'react';
import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AppShell } from '@/app/layouts/AppShell';
import { ProtectedRoute } from '@/features/auth/ProtectedRoute';
import { Skeleton } from '@/components/ui/Skeleton';

const LandingPage = lazy(() => import('@/features/onboarding/LandingPage'));
const DashboardPage = lazy(() => import('@/features/decisions/DashboardPage'));
const ProfilePage = lazy(() => import('@/features/profile/ProfilePage'));
const DecisionWizardPage = lazy(() => import('@/features/decisions/DecisionWizardPage'));
const SimulationWorkspacePage = lazy(() => import('@/features/scenarios/SimulationWorkspacePage'));
const DiagnosticsPage = lazy(() => import('@/features/diagnostics/DiagnosticsPage'));
const SettingsPage = lazy(() => import('@/features/settings/SettingsPage'));
const AuthPage = lazy(() => import('@/features/auth/AuthPage'));

function PageFallback() {
  return (
    <div className="mx-auto max-w-7xl px-4 py-10 sm:px-6 lg:px-8 space-y-4">
      <Skeleton className="h-10 w-64" />
      <Skeleton className="h-44 w-full" />
    </div>
  );
}

export function AppRouter() {
  return (
    <BrowserRouter>
      <Suspense fallback={<PageFallback />}>
        <Routes>
          <Route element={<AppShell />}>
            <Route path="/" element={<LandingPage />} />
            <Route path="/auth" element={<AuthPage />} />
            <Route path="/demo" element={<SimulationWorkspacePage isDemoRoute />} />
            <Route
              path="/dashboard"
              element={
                <ProtectedRoute>
                  <DashboardPage />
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
              path="/decisions/new"
              element={
                <ProtectedRoute>
                  <DecisionWizardPage />
                </ProtectedRoute>
              }
            />
            <Route
              path="/decisions/:decisionId"
              element={
                <ProtectedRoute>
                  <SimulationWorkspacePage />
                </ProtectedRoute>
              }
            />
            <Route path="/diagnostics" element={<DiagnosticsPage />} />
            <Route
              path="/settings"
              element={
                <ProtectedRoute>
                  <SettingsPage />
                </ProtectedRoute>
              }
            />
            <Route path="*" element={<Navigate to="/" replace />} />
          </Route>
        </Routes>
      </Suspense>
    </BrowserRouter>
  );
}
