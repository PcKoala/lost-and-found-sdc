import { useNavigate } from 'react-router-dom';
import { getNotificationCount } from '../api';
import { useApi } from '../hooks/useApi.js';
import { useAuth } from '../context/AuthContext.jsx';
import { BellIcon, GridIcon } from './icons.jsx';

export default function Header() {
  const { role } = useAuth();
  const navigate = useNavigate();
  const { data: count = 0 } = useApi(() => getNotificationCount(role), [role]);
  const label = count > 99 ? '99+' : String(count ?? 0);

  return (
    <header className="topbar">
      <div className="topbar-left">
        <GridIcon />
        <img src="/assets/binus-logo.png" alt="BINUS University" className="topbar-logo" />
        <span className="topbar-name">LOST &amp; FOUND</span>
      </div>
      <div className="topbar-right">
        <button
          type="button"
          className="bell"
          aria-label={`Notifications, ${label}`}
          onClick={() => navigate(role === 'staff' ? '/admin' : '/status')}
        >
          <BellIcon />
          {count > 0 && <span className="bell-badge">{label}</span>}
        </button>
        <div role="img" aria-label="Profile photo" className="avatar" />
      </div>
    </header>
  );
}
