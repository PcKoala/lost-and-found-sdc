import { Navigate, Outlet } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { ROLE_HOME } from '../utils/role.js';

// Full-page message while the session is checked, or when the API cannot be reached.
function Splash({ children }) {
  return <div className="splash">{children}</div>;
}

// Only logged-in users get past this; everyone else goes to /login.
export function RequireAuth() {
  const { status, error, retry } = useAuth();
  if (status === 'loading') return <Splash><p className="muted" role="status">Loading…</p></Splash>;
  if (status === 'error') {
    return (
      <Splash>
        <p className="error-box" role="alert">Could not check your login. {error?.message}</p>
        <button type="button" className="btn btn-outline btn-sm" onClick={retry}>Try again</button>
      </Splash>
    );
  }
  if (status !== 'in') return <Navigate to="/login" replace />;
  return <Outlet />;
}

// Students cannot open staff pages and staff cannot open student pages:
// they are sent to their own home instead.
export function RequireRole({ role }) {
  const { role: current } = useAuth();
  if (current !== role) return <Navigate to={ROLE_HOME[current]} replace />;
  return <Outlet />;
}

// The role's home, for unknown paths.
export function HomeRedirect() {
  const { role } = useAuth();
  return <Navigate to={ROLE_HOME[role] ?? '/login'} replace />;
}
