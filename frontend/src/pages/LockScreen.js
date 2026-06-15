import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';

export default function LockScreen({ request, onDelivered }) {
  const { logout } = useAuth();
  const [note, setNote] = useState('');
  const [busy, setBusy] = useState(false);
  const [now, setNow] = useState(new Date());

  useEffect(() => {
    const t = setInterval(() => setNow(new Date()), 1000);
    return () => clearInterval(t);
  }, []);

  const deliver = async () => {
    setBusy(true);
    try {
      await api.patch(`/requests/${request.id}/deliver`, { delivery_note: note });
      onDelivered && onDelivered();
    } finally { setBusy(false); }
  };

  const due = new Date(request.due_at);
  const diff = due - now;
  const overdue = diff < 0;
  const absMin = Math.floor(Math.abs(diff) / 60000);
  const h = Math.floor(absMin / 60), m = absMin % 60;

  return (
    <div style={{ minHeight: '100vh', display: 'flex', alignItems: 'center', justifyContent: 'center', padding: 20,
      background: 'radial-gradient(circle at 50% 20%, rgba(240,106,94,0.12), var(--bg) 60%)' }}>
      <div className="fade-in" style={{ width: '100%', maxWidth: 440, textAlign: 'center' }}>
        <div style={{ fontSize: 52, marginBottom: 8 }}>🔒</div>
        <div style={{ fontFamily: 'var(--font-display)', fontSize: 24, fontWeight: 900, color: 'var(--red)', marginBottom: 8 }}>
          التطبيق مقفول
        </div>
        <div style={{ color: 'var(--text-2)', fontSize: 14, marginBottom: 22, lineHeight: 1.8 }}>
          عندك طلب قرّب ميعاد تسليمه ولسه ماسلّمتش.<br/>
          لازم تسلّم الأول عشان تكمّل شغل.
        </div>

        <div className="card" style={{ textAlign: 'right', padding: 22 }}>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 10 }}>
            <span className="badge badge-accent">{request.type}</span>
            <span style={{ fontWeight: 700, fontSize: 16 }}>{request.title}</span>
          </div>
          {request.description && <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 12 }}>{request.description}</div>}

          <div style={{ background: 'var(--red-soft)', borderRadius: 10, padding: 12, marginBottom: 16, textAlign: 'center' }}>
            <div style={{ fontSize: 12, color: 'var(--text-2)' }}>{overdue ? 'متأخر عن الميعاد بـ' : 'باقي على الميعاد'}</div>
            <div style={{ fontFamily: 'var(--font-display)', fontSize: 26, fontWeight: 900, color: 'var(--red)' }}>
              {h}س {m}د
            </div>
          </div>

          <div className="form-group">
            <label className="form-label">ملاحظة أو لينك التسليم</label>
            <textarea className="textarea" value={note} onChange={e => setNote(e.target.value)} placeholder="لينك الملفات أو أي ملاحظة..." />
          </div>

          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', padding: 14 }} onClick={deliver} disabled={busy}>
            {busy ? 'جاري التسليم...' : '✓ تسليم الطلب'}
          </button>
        </div>

        <button className="btn btn-ghost btn-sm" style={{ marginTop: 16 }} onClick={logout}>
          تسجيل خروج
        </button>
      </div>
    </div>
  );
}
