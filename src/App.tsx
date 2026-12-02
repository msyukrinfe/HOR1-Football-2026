import { BrowserRouter, Navigate, Route, Routes } from 'react-router-dom';
import { AdminGuard } from './components/admin/AdminGuard';
import { AppShell } from './components/navigation/AppShell';
import { ErrorBoundary } from './components/ui/ErrorBoundary';
import { AuthProvider } from './context/AuthContext';
import { CompetitionProvider } from './context/CompetitionContext';
import { DisplayPage } from './pages/DisplayPage';
import { FixturesPage } from './pages/FixturesPage';
import { HomePage } from './pages/HomePage';
import { InstallPage } from './pages/InstallPage';
import { LiveScorePage } from './pages/LiveScorePage';
import { MatchDetailPage } from './pages/MatchDetailPage';
import { ResultsPage } from './pages/ResultsPage';
import { RulesPage } from './pages/RulesPage';
import { StandingsPage } from './pages/StandingsPage';
import { TeamDetailPage } from './pages/TeamDetailPage';
import { TeamsPage } from './pages/TeamsPage';
import { AdminByePage } from './pages/admin/AdminByePage';
import { AdminDashboardPage } from './pages/admin/AdminDashboardPage';
import { AdminDrawPage } from './pages/admin/AdminDrawPage';
import { AdminExportPage } from './pages/admin/AdminExportPage';
import { AdminLoginPage } from './pages/admin/AdminLoginPage';
import { AdminMatchControlPage } from './pages/admin/AdminMatchControlPage';
import { AdminMatchesPage } from './pages/admin/AdminMatchesPage';
import { AdminSettingsPage } from './pages/admin/AdminSettingsPage';

export default function App() {
  return (
    <ErrorBoundary>
      <AuthProvider>
        <CompetitionProvider>
          <BrowserRouter>
            <Routes>
              {/* Public Routes inside AppShell */}
              <Route
                path="/"
                element={
                  <AppShell>
                    <HomePage />
                  </AppShell>
                }
              />
              <Route
                path="/live"
                element={
                  <AppShell>
                    <LiveScorePage />
                  </AppShell>
                }
              />
              <Route
                path="/fixtures"
                element={
                  <AppShell>
                    <FixturesPage />
                  </AppShell>
                }
              />
              <Route
                path="/matches/:id"
                element={
                  <AppShell>
                    <MatchDetailPage />
                  </AppShell>
                }
              />
              <Route
                path="/standings"
                element={
                  <AppShell>
                    <StandingsPage />
                  </AppShell>
                }
              />
              <Route
                path="/teams"
                element={
                  <AppShell>
                    <TeamsPage />
                  </AppShell>
                }
              />
              <Route
                path="/teams/:code"
                element={
                  <AppShell>
                    <TeamDetailPage />
                  </AppShell>
                }
              />
              <Route
                path="/rules"
                element={
                  <AppShell>
                    <RulesPage />
                  </AppShell>
                }
              />
              <Route
                path="/install"
                element={
                  <AppShell>
                    <InstallPage />
                  </AppShell>
                }
              />
              <Route
                path="/results"
                element={
                  <AppShell>
                    <ResultsPage />
                  </AppShell>
                }
              />

              {/* Full-Screen Landscape TV Display (no nav bars) */}
              <Route path="/display" element={<DisplayPage />} />

              {/* Simplified Admin Authentication & Protected Routes */}
              <Route path="/admin/login" element={<AdminLoginPage />} />
              <Route
                path="/admin"
                element={
                  <AdminGuard>
                    <AdminDashboardPage />
                  </AdminGuard>
                }
              />
              <Route
                path="/admin/matches"
                element={
                  <AdminGuard>
                    <AdminMatchesPage />
                  </AdminGuard>
                }
              />
              <Route
                path="/admin/matches/:id"
                element={
                  <AdminGuard>
                    <AdminMatchControlPage />
                  </AdminGuard>
                }
              />
              <Route
                path="/admin/draw"
                element={
                  <AdminGuard>
                    <AdminDrawPage />
                  </AdminGuard>
                }
              />
              <Route
                path="/admin/bye"
                element={
                  <AdminGuard>
                    <AdminByePage />
                  </AdminGuard>
                }
              />
              <Route
                path="/admin/settings"
                element={
                  <AdminGuard>
                    <AdminSettingsPage />
                  </AdminGuard>
                }
              />
              <Route
                path="/admin/export"
                element={
                  <AdminGuard>
                    <AdminExportPage />
                  </AdminGuard>
                }
              />

              {/* Fallback */}
              <Route path="*" element={<Navigate to="/" replace />} />
            </Routes>
          </BrowserRouter>
        </CompetitionProvider>
      </AuthProvider>
    </ErrorBoundary>
  );
}
