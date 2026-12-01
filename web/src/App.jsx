import { Link, Navigate, Route, Routes, useLocation } from 'react-router-dom';
import { useAuth, RequireAuth } from './context/AuthContext.jsx';
import { AppShell } from './components/AppShell.jsx';
import { LoginPage } from './pages/Login.jsx';
import { RegisterPage } from './pages/Register.jsx';
import { DashboardPage } from './pages/Dashboard.jsx';
import { TicketsPage } from './pages/Tickets.jsx';
import { TicketDetailPage } from './pages/TicketDetail.jsx';
import { NewTicketPage } from './pages/NewTicket.jsx';
import { TeamPage } from './pages/Team.jsx';
import { AnalyticsPage } from './pages/Analytics.jsx';
import { SettingsPage } from './pages/Settings.jsx';
import { AdminDashboardPage } from './pages/dashboards/AdminDashboard.jsx';
import { ManagerDashboardPage } from './pages/dashboards/ManagerDashboard.jsx';
import { TechnicianDashboardPage } from './pages/dashboards/TechnicianDashboard.jsx';
import { homeForRole } from './lib/portals.js';
import { Button, EmptyState } from './components/ui.jsx';

function NotFoundPage() {
  return (
    <div className="flex min-h-screen items-center justify-center p-6">
      <div className="surface max-w-md p-6 text-center">
        <EmptyState
          icon="🧭"
          title="That page does not exist"
          description="The link may be out of date, or the ticket was removed."
          action={
            <Link to="/">
              <Button variant="primary">Back to dashboard</Button>
            </Link>
          }
        />
      </div>
    </div>
  );
}

/** `/` is the reporter home; staff always land on the dashboard for their post. */
function RoleHome() {
  const { user } = useAuth();
  const home = homeForRole(user?.role);
  if (home !== '/') return <Navigate to={home} replace />;
  return <DashboardPage />;
}

/** Signed-in users don't need to see the auth screens again. */
function PublicOnly({ children }) {
  const { isAuthenticated, status } = useAuth();
  const location = useLocation();
  if (status === 'loading') return null;
  // Send the user back to the page that asked them to sign in (e.g. /tickets/3)
  // instead of always dumping them on the dashboard.
  if (isAuthenticated) return <Navigate to={location.state?.from ?? '/'} replace />;
  return children;
}

export function App() {
  return (
    <Routes>
      {/* One door per post — the API also refuses a sign-in from the wrong portal. */}
      <Route
        path="/login"
        element={
          <PublicOnly>
            <LoginPage portal="REQUESTER" />
          </PublicOnly>
        }
      />
      <Route
        path="/technician/login"
        element={
          <PublicOnly>
            <LoginPage portal="TECHNICIAN" />
          </PublicOnly>
        }
      />
      <Route
        path="/manager/login"
        element={
          <PublicOnly>
            <LoginPage portal="MANAGER" />
          </PublicOnly>
        }
      />
      <Route
        path="/admin/login"
        element={
          <PublicOnly>
            <LoginPage portal="ADMIN" />
          </PublicOnly>
        }
      />
      <Route
        path="/register"
        element={
          <PublicOnly>
            <RegisterPage />
          </PublicOnly>
        }
      />

      <Route
        element={
          <RequireAuth>
            <AppShell />
          </RequireAuth>
        }
      >
        <Route path="/" element={<RoleHome />} />
        <Route
          path="/technician"
          element={
            <RequireAuth roles={['TECHNICIAN']}>
              <TechnicianDashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="/manager"
          element={
            <RequireAuth roles={['ADMIN', 'MANAGER']}>
              <ManagerDashboardPage />
            </RequireAuth>
          }
        />
        <Route
          path="/admin"
          element={
            <RequireAuth roles={['ADMIN']}>
              <AdminDashboardPage />
            </RequireAuth>
          }
        />
        <Route path="/tickets" element={<TicketsPage />} />
        <Route path="/tickets/:id" element={<TicketDetailPage />} />
        <Route path="/new" element={<NewTicketPage />} />
        <Route path="/team" element={<TeamPage />} />
        <Route
          path="/analytics"
          element={
            <RequireAuth roles={['ADMIN', 'MANAGER']}>
              <AnalyticsPage />
            </RequireAuth>
          }
        />
        <Route path="/settings" element={<SettingsPage />} />
      </Route>

      <Route path="*" element={<NotFoundPage />} />
    </Routes>
  );
}
