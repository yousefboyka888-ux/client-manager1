import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';

export default function ModeratorCheck() {
  const { user, logout } = useAuth();
  const [today, setToday] = useState(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(new Date());

  const load = () => api.get('/attendance/today').then(r => setToday(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);
  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const checkIn = async () => {
    setBusy(true);
    try { const r = await api.post('/attendance/checkin'); setToday(r.data); } finally { setBusy(false); }
  };
  const checkOut = async () => {
    setBusy(true);
    try { const r = await api.post('/attendance/checkout'); setToday(r.data); } finally { setBusy(false); }
  };

  const fmtTime = (d) => d ? new Date(d).toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' }) : '—';
  const fmtDate = (d) => d ? new Date(d).toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long' }) : '';

  // الحالة: لسه ماعملش دخول | داخل (يقدر يخرج) | خلص اليوم
  const checkedIn = today && today.check_in && !today.check_out;
  const doneToday = today && today.check_in && today.check_out;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column', alignItems: 'center', justifyContent: 'center', padding: 24, background: 'radial-gradient(circle at 30% 20%, #fbf6ee 0%, var(--bg) 55%)' }}>
      <div className="fade-in" style={{ width: '100%', maxWidth: 420, textAlign: 'center' }}>

        {/* ساعة حية */}
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 52, fontWeight: 800, color: 'var(--accent)', letterSpacing: '-0.02em', lineHeight: 1 }}>
          {now.toLocaleTimeString('ar-EG', { hour: '2-digit', minute: '2-digit' })}
        </div>
        <div style={{ color: 'var(--text-2)', fontSize: 15, marginTop: 8, marginBottom: 4 }}>
          {now.toLocaleDateString('ar-EG', { weekday: 'long', day: 'numeric', month: 'long', year: 'numeric' })}
        </div>
        <div style={{ color: 'var(--text)', fontSize: 18, fontWeight: 700, marginTop: 16, fontFamily: 'var(--font-display)' }}>
          أهلاً {user?.username} 👋
        </div>

        <div className="card" style={{ marginTop: 28, padding: 28 }}>
          {loading ? (
            <div style={{ color: 'var(--text-2)', padding: 20 }}>جاري التحميل...</div>
          ) : doneToday ? (
            <>
              <div style={{ fontSize: 44, marginBottom: 8 }}>✅</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, fontWeight: 800, marginBottom: 16 }}>خلصت شغل النهاردة</div>
              <div className="tax-box" style={{ marginTop: 0, textAlign: 'right' }}>
                <div className="tax-line"><span>سجّلت دخول</span><span style={{ color: 'var(--green)', fontWeight: 700 }}>{fmtTime(today.check_in)}</span></div>
                <div className="tax-line"><span>سجّلت خروج</span><span style={{ color: 'var(--red)', fontWeight: 700 }}>{fmtTime(today.check_out)}</span></div>
              </div>
              <div style={{ color: 'var(--text-3)', fontSize: 13, marginTop: 16 }}>تقدر تقفل دلوقتي. شكراً على شغلك النهاردة.</div>
            </>
          ) : checkedIn ? (
            <>
              <div style={{ fontSize: 44, marginBottom: 8 }}>🟢</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, fontWeight: 800, marginBottom: 6 }}>إنت داخل دلوقتي</div>
              <div style={{ color: 'var(--text-2)', fontSize: 14, marginBottom: 20 }}>
                سجّلت دخول الساعة <b style={{ color: 'var(--green)' }}>{fmtTime(today.check_in)}</b>
              </div>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 16, fontSize: 16, background: 'linear-gradient(135deg, var(--red), #97493d)', boxShadow: '0 4px 14px rgba(176,89,76,0.3)' }} onClick={checkOut} disabled={busy}>
                {busy ? 'لحظة...' : '🚪 تسجيل خروج'}
              </button>
            </>
          ) : (
            <>
              <div style={{ fontSize: 44, marginBottom: 8 }}>👋</div>
              <div style={{ fontFamily: 'var(--font-display)', fontSize: 19, fontWeight: 800, marginBottom: 6 }}>ابدأ يومك</div>
              <div style={{ color: 'var(--text-2)', fontSize: 14, marginBottom: 20 }}>اضغط عشان تسجّل دخولك</div>
              <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 16, fontSize: 16 }} onClick={checkIn} disabled={busy}>
                {busy ? 'لحظة...' : '✓ تسجيل دخول'}
              </button>
            </>
          )}
        </div>

        <button className="btn btn-ghost btn-sm" style={{ marginTop: 18 }} onClick={logout}>
          تسجيل خروج من الحساب
        </button>
      </div>
    </div>
  );
}
