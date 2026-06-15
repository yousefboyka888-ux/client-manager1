import { useState, useEffect } from 'react';
import { Outlet, useNavigate, useLocation } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { can, roleLabel } from '../roles';
import api from '../api';

const I = {
  dash: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="3" width="7" height="7" rx="1"/><rect x="14" y="3" width="7" height="7" rx="1"/><rect x="14" y="14" width="7" height="7" rx="1"/><rect x="3" y="14" width="7" height="7" rx="1"/></svg>,
  clients: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/><path d="M16 3.13a4 4 0 010 7.75"/></svg>,
  ads: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 010 14.14"/><path d="M15.54 8.46a5 5 0 010 7.07"/></svg>,
  requests: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>,
  packages: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></svg>,
  profit: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><line x1="12" y1="1" x2="12" y2="23"/><path d="M17 5H9.5a3.5 3.5 0 000 7h5a3.5 3.5 0 010 7H6"/></svg>,
  team: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/><path d="M23 21v-2a4 4 0 00-3-3.87"/></svg>,
  time: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>,
  bell: <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M18 8A6 6 0 006 8c0 7-3 9-3 9h18s-3-2-3-9"/><path d="M13.73 21a2 2 0 01-3.46 0"/></svg>,
};

export default function Layout() {
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const location = useLocation();
  const role = user?.role;

  const [notifs, setNotifs] = useState([]);
  const [unseen, setUnseen] = useState(0);
  const [showNotifs, setShowNotifs] = useState(false);

  const loadNotifs = () => {
    api.get('/notifications/unseen-count').then(r => setUnseen(r.data.count)).catch(() => {});
  };
  useEffect(() => {
    loadNotifs();
    const t = setInterval(loadNotifs, 30000);
    return () => clearInterval(t);
  }, []);

  const openNotifs = async () => {
    setShowNotifs(true);
    try {
      const r = await api.get('/notifications');
      setNotifs(r.data);
      await api.patch('/notifications/seen');
      setUnseen(0);
    } catch {}
  };

  const allItems = [
    { path: '/dashboard', label: 'الرئيسية', icon: I.dash, show: can.seeDashboard(role) },
    { path: '/clients', label: 'العملاء', icon: I.clients, show: can.seeClients(role) },
    { path: '/ads', label: 'الإعلانات', icon: I.ads, show: can.seeAds(role) },
    { path: '/requests', label: 'الطلبات', icon: I.requests, show: can.seeRequests(role) },
    { path: '/packages', label: 'الباكيدجات', icon: I.packages, show: can.seePackages(role) },
    { path: '/profit', label: 'صافي الربح', icon: I.profit, show: can.seeProfit(role) },
    { path: '/moderator-time', label: 'مودريتور تايم', icon: I.time, show: can.seeModeratorTime(role) },
    { path: '/team', label: 'الفريق', icon: I.team, show: can.seeTeam(role) },
  ];
  const items = allItems.filter(i => i.show);
  const mobileMain = items.slice(0, 4);
  const mobileMore = items.slice(4);
  const [showMore, setShowMore] = useState(false);
  const initials = user?.username?.slice(0,2).toUpperCase() || 'US';

  const fmtNotif = (d) => new Date(d).toLocaleString('ar-EG', { day:'numeric', month:'short', hour:'2-digit', minute:'2-digit' });

  return (
    <div className="layout">
      <aside className="sidebar">
        <div className="sidebar-logo">
          <h1><span className="crown">✦</span> Client Manager</h1>
          <p>إدارة العملاء والمشاريع</p>
        </div>
        <nav className="sidebar-nav">
          {items.map(item => (
            <button key={item.path} className={`nav-item ${location.pathname.startsWith(item.path) ? 'active' : ''}`} onClick={() => navigate(item.path)}>
              {item.icon}{item.label}
            </button>
          ))}
        </nav>
        <div className="sidebar-footer">
          <button className="nav-item" style={{ position: 'relative', marginBottom: 6 }} onClick={openNotifs}>
            {I.bell}الإشعارات
            {unseen > 0 && <span className="notif-dot" style={{ position: 'static', marginRight: 'auto' }}>{}</span>}
            {unseen > 0 && <span className="badge badge-red" style={{ marginRight: 'auto' }}>{unseen}</span>}
          </button>
          <div className="user-chip">
            <div className="avatar av-accent">{initials}</div>
            <div style={{ flex: 1, minWidth: 0 }}>
              <div style={{ fontSize: 13, fontWeight: 700, overflow: 'hidden', textOverflow: 'ellipsis', whiteSpace: 'nowrap' }}>{user?.username}</div>
              <div style={{ fontSize: 11, color: 'var(--text-3)' }}>{roleLabel(role)}</div>
            </div>
            <button className="btn btn-ghost btn-icon btn-sm" onClick={logout} title="خروج">
              <svg width="15" height="15" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            </button>
          </div>
        </div>
      </aside>

      <div style={{ flex: 1, display: 'flex', flexDirection: 'column', minWidth: 0 }}>
        <div className="mobile-topbar">
          <h1>✦ Client Manager</h1>
          <div style={{ display: 'flex', gap: 6 }}>
            <button className="btn btn-ghost btn-icon btn-sm" style={{ position: 'relative' }} onClick={openNotifs}>
              {I.bell}
              {unseen > 0 && <span className="notif-dot" />}
            </button>
            <button className="btn btn-ghost btn-icon btn-sm" onClick={logout}>
              <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M9 21H5a2 2 0 01-2-2V5a2 2 0 012-2h4"/><polyline points="16 17 21 12 16 7"/><line x1="21" y1="12" x2="9" y2="12"/></svg>
            </button>
          </div>
        </div>
        <main className="main"><Outlet /></main>
      </div>

      <nav className="mobile-nav">
        {mobileMain.map(item => (
          <button key={item.path} className={`mobile-nav-item ${location.pathname.startsWith(item.path) ? 'active' : ''}`} onClick={() => navigate(item.path)}>
            {item.icon}{item.label}
          </button>
        ))}
        {mobileMore.length > 0 && (
          <button className={`mobile-nav-item ${showMore ? 'active' : ''}`} onClick={() => setShowMore(true)}>
            <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><circle cx="12" cy="12" r="1"/><circle cx="19" cy="12" r="1"/><circle cx="5" cy="12" r="1"/></svg>
            المزيد
          </button>
        )}
      </nav>

      {/* قائمة المزيد على الموبايل */}
      {showMore && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowMore(false)} style={{ alignItems: 'flex-end', padding: 0 }}>
          <div style={{ width: '100%', background: 'var(--surface)', borderTopLeftRadius: 22, borderTopRightRadius: 22, border: '1px solid var(--border)', padding: 16, paddingBottom: 'calc(16px + env(safe-area-inset-bottom))', animation: 'slideUp 0.25s ease' }}>
            <div style={{ width: 40, height: 4, background: 'var(--border-2)', borderRadius: 4, margin: '0 auto 16px' }} />
            <div style={{ display: 'grid', gridTemplateColumns: 'repeat(3, 1fr)', gap: 10 }}>
              {mobileMore.map(item => (
                <button key={item.path}
                  className={location.pathname.startsWith(item.path) ? 'card' : ''}
                  onClick={() => { navigate(item.path); setShowMore(false); }}
                  style={{
                    display: 'flex', flexDirection: 'column', alignItems: 'center', gap: 8,
                    padding: '18px 8px', borderRadius: 14, cursor: 'pointer', fontFamily: 'inherit',
                    border: `1px solid ${location.pathname.startsWith(item.path) ? 'var(--accent)' : 'var(--border)'}`,
                    background: location.pathname.startsWith(item.path) ? 'var(--accent-soft)' : 'var(--surface-2)',
                    color: location.pathname.startsWith(item.path) ? 'var(--accent-2)' : 'var(--text)',
                    fontSize: 12, fontWeight: 600, margin: 0,
                  }}>
                  <span style={{ display: 'flex', width: 22, height: 22 }}>{item.icon}</span>
                  {item.label}
                </button>
              ))}
            </div>
            <button className="btn" style={{ width: '100%', justifyContent: 'center', marginTop: 14 }} onClick={() => setShowMore(false)}>إغلاق</button>
          </div>
        </div>
      )}

      {/* لوحة الإشعارات */}
      {showNotifs && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setShowNotifs(false)}>
          <div className="modal" style={{ maxHeight: '80vh', overflowY: 'auto' }}>
            <div className="modal-title">الإشعارات</div>
            {notifs.length === 0 ? (
              <div style={{ color: 'var(--text-3)', textAlign: 'center', padding: 24 }}>مفيش إشعارات</div>
            ) : notifs.map(n => (
              <div key={n.id} style={{ padding: '12px 0', borderBottom: '1px solid var(--border)' }}>
                <div style={{ fontSize: 14 }}>{n.message}</div>
                <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 3 }}>{fmtNotif(n.created_at)}</div>
              </div>
            ))}
            <div className="modal-footer">
              <button className="btn" onClick={() => setShowNotifs(false)}>إغلاق</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
