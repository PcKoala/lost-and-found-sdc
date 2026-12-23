import { Route, Routes } from 'react-router-dom';
import Layout from './components/Layout.jsx';
import { HomeRedirect, RequireAuth, RequireRole } from './components/Guards.jsx';
import Login from './pages/Login.jsx';
import Main from './pages/Main.jsx';
import Lapor from './pages/Lapor.jsx';
import Temuan from './pages/Temuan.jsx';
import Status from './pages/Status.jsx';
import History from './pages/History.jsx';
import Barang from './pages/Barang.jsx';
import Hilang from './pages/Hilang.jsx';
import Klaim from './pages/Klaim.jsx';
import Admin from './pages/Admin.jsx';

export default function App() {
  return (
    <Routes>
      <Route path="login" element={<Login />} />
      <Route element={<RequireAuth />}>
        <Route element={<Layout />}>
          <Route element={<RequireRole role="student" />}>
            <Route index element={<Main />} />
            <Route path="lapor" element={<Lapor />} />
            <Route path="temuan" element={<Temuan />} />
            <Route path="status" element={<Status />} />
            <Route path="history" element={<History />} />
            <Route path="barang" element={<Barang />} />
            <Route path="barang/:id" element={<Klaim />} />
            <Route path="hilang" element={<Hilang />} />
          </Route>
          <Route element={<RequireRole role="staff" />}>
            <Route path="admin" element={<Admin />} />
          </Route>
          <Route path="*" element={<HomeRedirect />} />
        </Route>
      </Route>
    </Routes>
  );
}
