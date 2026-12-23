import { Link, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext.jsx';
import { brand } from '../utils/role.js';
import { BriefcaseIcon, DashboardIcon, DocIcon, HistoryIcon, LostIcon, SmileIcon } from './icons.jsx';

// `match`: paths that highlight the link (Item Detail highlights Found Items, etc.)
const STUDENT_NAV = [
  { to: '/', label: 'Dashboard', Icon: DashboardIcon, match: (p) => p === '/' },
  { to: '/barang', label: 'Found Items', Icon: BriefcaseIcon, match: (p) => p.startsWith('/barang') },
  { to: '/hilang', label: 'Lost Items', Icon: LostIcon, match: (p) => p === '/hilang' },
  { to: '/lapor', label: 'Report', Icon: DocIcon, match: (p) => p === '/lapor' || p === '/temuan' },
  { to: '/status', label: 'My Status', Icon: DashboardIcon, match: (p) => p === '/status' },
  { to: '/history', label: 'History', Icon: HistoryIcon, match: (p) => p === '/history' },
];
const STAFF_NAV = [
  { to: '/admin', label: 'Dashboard', Icon: DashboardIcon, match: (p) => p === '/admin' },
];

export default function Sidebar() {
  const { role, user, logout } = useAuth();
  const { pathname } = useLocation();
  const isStaff = role === 'staff';
  const nav = isStaff ? STAFF_NAV : STUDENT_NAV;

  return (
    <aside className="sidebar">
      <div className="role-card">
        <div className="role-card-top">
          <span className="role-label"><SmileIcon />{isStaff ? 'SDC Staff' : 'Student'}</span>
          <button type="button" className="role-change" onClick={logout}>LOGOUT</button>
        </div>
        <div className="role-info">
          <strong>{isStaff ? user.nama_staff : user.nama_mahasiswa}</strong>
          {isStaff
            ? <span>{user.role}<br />{brand(user.kampus)}</span>
            : <span>{user.nim}<br />{user.jenjang}<br />{brand(user.kampus)}</span>}
        </div>
      </div>
      <nav className="side-nav">
        {nav.map(({ to, label, Icon, match }) => {
          const active = match(pathname);
          return (
            <Link key={to} to={to} className={`side-link${active ? ' active' : ''}`} aria-current={active ? 'page' : undefined}>
              <Icon />{label}
            </Link>
          );
        })}
      </nav>
    </aside>
  );
}
