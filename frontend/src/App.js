import { useState, useEffect } from 'react';
import { Routes, Route, Navigate } from 'react-router-dom';
import { useAuth } from './context/AuthContext';
import { can } from './roles';
import api from './api';
import Layout from './components/Layout';
import Login from './pages/Login';
import Setup from './pages/Setup';
import Dashboard from './pages/Dashboard';
import Clients from './pages/Clients';
import ClientDetail from './pages/ClientDetail';
import Ads from './pages/Ads';
import Team from './pages/Team';
import Packages from './pages/Packages';
import AdminDash from './pages/AdminDash';
import ModeratorCheck from './pages/ModeratorCheck';
import ModeratorTime from './pages/ModeratorTime';
import Requests from './pages/Requests';
import LockScreen from './pages/LockScreen';

function Loading() {
  return <div style={{ display:'flex',alignItems:'center',justifyContent:'center',height:'100vh',color:'var(--text-2)' }}>جاري التحميل...</div>;
}

// يتحقق لو اليوزر مقفول عليه بسبب طلب فات ميعاده
function LockGate({ children }) {
  const { user } = useAuth();
  const [lock, setLock] = useState({ checked: false, locked: false, request: null });

  const check = () => {
    api.get('/requests/lock-status')
      .then(r => setLock({ checked: true, locked: r.data.locked, request: r.data.request }))
      .catch(() => setLock({ checked: true, locked: false, request: null }));
  };
  useEffect(() => {
    if (can.isModerator(user?.role)) { setLock({ checked: true, locked: false }); return; }
    check();
    const t = setInterval(check, 60000);
    return () => clearInterval(t);
  }, []);

  if (!lock.checked) return <Loading />;
  if (lock.locked && lock.request) return <LockScreen request={lock.request} onDelivered={check} />;
  return children;
}

function PrivateRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" />;
  if (can.isModerator(user.role)) return <Navigate to="/check" />;
  return <LockGate>{children}</LockGate>;
}

function RoleRoute({ children, allow }) {
  const { user, loading } = useAuth();
  if (loading) return null;
  if (!user) return <Navigate to="/login" />;
  if (!allow(user.role)) return <Navigate to="/" />;
  return children;
}

function HomeRedirect() {
  const { user } = useAuth();
  if (can.isModerator(user?.role)) return <Navigate to="/check" />;
  if (can.seeDashboard(user?.role)) return <Navigate to="/dashboard" />;
  if (can.seeAds(user?.role)) return <Navigate to="/ads" />;
  return <Navigate to="/dashboard" />;
}

function ModeratorRoute({ children }) {
  const { user, loading } = useAuth();
  if (loading) return <Loading />;
  if (!user) return <Navigate to="/login" />;
  return children;
}

export default function App() {
  return (
    <Routes>
      <Route path="/login" element={<Login />} />
      <Route path="/setup" element={<Setup />} />
      <Route path="/check" element={<ModeratorRoute><ModeratorCheck /></ModeratorRoute>} />
      <Route path="/" element={<PrivateRoute><Layout /></PrivateRoute>}>
        <Route index element={<HomeRedirect />} />
        <Route path="dashboard" element={<RoleRoute allow={can.seeDashboard}><Dashboard /></RoleRoute>} />
        <Route path="clients" element={<RoleRoute allow={can.seeClients}><Clients /></RoleRoute>} />
        <Route path="clients/:id" element={<RoleRoute allow={can.seeClients}><ClientDetail /></RoleRoute>} />
        <Route path="ads" element={<RoleRoute allow={can.seeAds}><Ads /></RoleRoute>} />
        <Route path="requests" element={<RoleRoute allow={can.seeRequests}><Requests /></RoleRoute>} />
        <Route path="team" element={<RoleRoute allow={can.seeTeam}><Team /></RoleRoute>} />
        <Route path="packages" element={<RoleRoute allow={can.seePackages}><Packages /></RoleRoute>} />
        <Route path="profit" element={<RoleRoute allow={can.seeProfit}><AdminDash /></RoleRoute>} />
        <Route path="moderator-time" element={<RoleRoute allow={can.seeModeratorTime}><ModeratorTime /></RoleRoute>} />
      </Route>
    </Routes>
  );
}
