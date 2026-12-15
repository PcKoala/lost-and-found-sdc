import { Outlet } from 'react-router-dom';
import Header from './Header.jsx';
import Sidebar from './Sidebar.jsx';

// Shared frame for logged-in users: header on top, blue sidebar on the left, page on the right.
export default function Layout() {
  return (
    <div className="app">
      <Header />
      <div className="shell">
        <Sidebar />
        <main className="content"><Outlet /></main>
      </div>
    </div>
  );
}
