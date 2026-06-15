import { useState, useEffect } from 'react';
import api from '../api';
import { roleLabel } from '../roles';

export default function ModeratorTime() {
  const [log, setLog] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/attendance/log').then(r => setLog(r.data)).finally(() => setLoading(false));
  }, []);

  const fmtTime = (d) => d ? new Date(d).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '—';
  const fmtDate = (d) => d ? new Date(d).toLocaleDateString('ar-EG', { weekday: 'short', day: 'numeric', month: 'short' }) : '';
  const duration = (a, b) => {
    if (!a || !b) return null;
    const mins = Math.round((new Date(b) - new Date(a)) / 60000);
    const h = Math.floor(mins / 60), m = mins % 60;
    return `${h}س ${m}د`;
  };

  // نجمّع حسب التاريخ
  const byDate = {};
  log.forEach(r => { (byDate[r.work_date] = byDate[r.work_date] || []).push(r); });

  if (loading) return <div className="page"><div style={{ color: 'var(--text-2)', padding: 48 }}>جاري التحميل...</div></div>;

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">سجل الدخول والخروج</div>
          <div className="page-sub">مواعيد حضور وانصراف الفريق</div>
        </div>
      </div>

      {log.length === 0 ? (
        <div className="empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/></svg>
          <h3>مفيش تسجيلات لسه</h3>
          <p>هتظهر هنا مواعيد دخول وخروج الفريق</p>
        </div>
      ) : Object.entries(byDate).map(([date, rows]) => (
        <div key={date} className="card">
          <div style={{ fontWeight: 700, marginBottom: 12, fontFamily: 'var(--font-display)', fontSize: 15 }}>{fmtDate(date)}</div>
          {rows.map(r => (
            <div key={r.id} style={{ display: 'flex', alignItems: 'center', gap: 12, padding: '10px 0', borderBottom: '1px solid var(--border)' }}>
              <div className="avatar av-accent" style={{ width: 34, height: 34, fontSize: 13 }}>{r.username.slice(0,2).toUpperCase()}</div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 600 }}>{r.username}</div>
                <div style={{ fontSize: 11.5, color: 'var(--text-3)' }}>{roleLabel(r.role)}</div>
              </div>
              <div style={{ textAlign: 'center' }}>
                <div style={{ fontSize: 11, color: 'var(--text-3)' }}>دخول</div>
                <div style={{ fontWeight: 700, color: 'var(--green)', fontSize: 13 }}>{fmtTime(r.check_in)}</div>
              </div>
              <div style={{ textAlign: 'center', minWidth: 60 }}>
                <div style={{ fontSize: 11, color: 'var(--text-3)' }}>خروج</div>
                <div style={{ fontWeight: 700, color: 'var(--red)', fontSize: 13 }}>{fmtTime(r.check_out)}</div>
              </div>
              {duration(r.check_in, r.check_out) && (
                <span className="badge badge-gray">{duration(r.check_in, r.check_out)}</span>
              )}
            </div>
          ))}
        </div>
      ))}
    </div>
  );
}
