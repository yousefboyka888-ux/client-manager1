import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';

const TYPES = ['ديزاين', 'فيديو', 'كتابة محتوى', 'مونتاج', 'إعلان', 'أخرى'];

export default function Requests() {
  const { user } = useAuth();
  const [requests, setRequests] = useState([]);
  const [team, setTeam] = useState([]);
  const [tab, setTab] = useState('incoming');
  const [modal, setModal] = useState(false);
  const [deliverModal, setDeliverModal] = useState(null);
  const [form, setForm] = useState({ to_user: '', type: 'ديزاين', title: '', description: '', due_date: '', due_time: '' });
  const [deliverNote, setDeliverNote] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');

  const load = () => api.get('/requests').then(r => setRequests(r.data)).finally(() => setLoading(false));
  useEffect(() => {
    load();
    api.get('/auth/team').then(r => setTeam(r.data.filter(u => u.id !== user.id))).catch(() => {});
  }, []);

  const create = async () => {
    setError('');
    if (!form.to_user || !form.title || !form.due_date || !form.due_time) { setError('املأ كل الحقول المطلوبة'); return; }
    const due_at = new Date(`${form.due_date}T${form.due_time}`).toISOString();
    try {
      await api.post('/requests', { to_user: form.to_user, type: form.type, title: form.title, description: form.description, due_at });
      setForm({ to_user: '', type: 'ديزاين', title: '', description: '', due_date: '', due_time: '' });
      setModal(false); load();
    } catch (e) { setError(e.response?.data?.error || 'حصل خطأ'); }
  };

  const deliver = async () => {
    await api.patch(`/requests/${deliverModal.id}/deliver`, { delivery_note: deliverNote });
    setDeliverModal(null); setDeliverNote(''); load();
  };
  const accept = async (id) => { await api.patch(`/requests/${id}/accept`); load(); };
  const del = async (id) => { if (window.confirm('تمسح الطلب؟')) { await api.delete(`/requests/${id}`); load(); } };

  const incoming = requests.filter(r => r.to_name && r.to_user === user.id);
  const outgoing = requests.filter(r => r.from_user === user.id);
  const list = tab === 'incoming' ? incoming : outgoing;

  const fmtDue = (d) => new Date(d).toLocaleString('ar-EG', { day: 'numeric', month: 'short', hour: '2-digit', minute: '2-digit' });
  const statusBadge = (s) => ({ pending: 'badge-amber', delivered: 'badge-indigo', done: 'badge-green' }[s] || 'badge-gray');
  const statusLabel = (s) => ({ pending: 'في الانتظار', delivered: 'تم التسليم', done: 'مقبول ✓' }[s] || s);

  const isOverdueSoon = (r) => {
    if (r.status !== 'pending') return false;
    const diff = new Date(r.due_at) - new Date();
    return diff <= 2 * 3600 * 1000;
  };

  if (loading) return <div className="page"><div style={{ color: 'var(--text-2)', padding: 48 }}>جاري التحميل...</div></div>;

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">الطلبات</div>
          <div className="page-sub">ابعت واستقبل طلبات شغل من الفريق</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setError(''); setModal(true); }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          طلب جديد
        </button>
      </div>

      <div className="pill-tabs" style={{ marginBottom: 18 }}>
        <button className={`pill-tab ${tab === 'incoming' ? 'active' : ''}`} onClick={() => setTab('incoming')}>جايلي ({incoming.length})</button>
        <button className={`pill-tab ${tab === 'outgoing' ? 'active' : ''}`} onClick={() => setTab('outgoing')}>بعتها ({outgoing.length})</button>
      </div>

      {list.length === 0 ? (
        <div className="empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 15a2 2 0 01-2 2H7l-4 4V5a2 2 0 012-2h14a2 2 0 012 2z"/></svg>
          <h3>مفيش طلبات</h3>
          <p>{tab === 'incoming' ? 'مفيش طلبات جايالك' : 'لسه مابعتش طلبات'}</p>
        </div>
      ) : list.map(r => (
        <div key={r.id} className="card" style={isOverdueSoon(r) ? { borderColor: 'var(--red)' } : {}}>
          <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
            <div style={{ flex: 1 }}>
              <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4, flexWrap: 'wrap' }}>
                <span className="badge badge-accent">{r.type}</span>
                <span style={{ fontWeight: 700, fontSize: 15 }}>{r.title}</span>
              </div>
              {r.description && <div style={{ fontSize: 13, color: 'var(--text-2)', marginBottom: 6 }}>{r.description}</div>}
              <div style={{ fontSize: 12, color: 'var(--text-3)', display: 'flex', gap: 12, flexWrap: 'wrap' }}>
                <span>{tab === 'incoming' ? `من: ${r.from_name}` : `لـ: ${r.to_name}`}</span>
                <span style={{ color: isOverdueSoon(r) ? 'var(--red)' : 'var(--text-3)' }}>⏰ التسليم: {fmtDue(r.due_at)}</span>
              </div>
              {r.delivery_note && <div style={{ fontSize: 12, color: 'var(--green)', marginTop: 6 }}>📎 {r.delivery_note}</div>}
            </div>
            <span className={`badge ${statusBadge(r.status)}`}>{statusLabel(r.status)}</span>
          </div>

          <div style={{ display: 'flex', gap: 8, marginTop: 12, justifyContent: 'flex-start' }}>
            {tab === 'incoming' && r.status === 'pending' && (
              <button className="btn btn-primary btn-sm" onClick={() => { setDeliverModal(r); setDeliverNote(''); }}>تسليم</button>
            )}
            {tab === 'outgoing' && r.status === 'delivered' && (
              <button className="btn btn-primary btn-sm" onClick={() => accept(r.id)}>قبول التسليم</button>
            )}
            {tab === 'outgoing' && (
              <button className="btn btn-danger btn-sm" onClick={() => del(r.id)}>مسح</button>
            )}
          </div>
        </div>
      ))}

      {/* مودال طلب جديد */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal" style={{ maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="modal-title">طلب جديد</div>
            {error && <div className="error-msg">{error}</div>}
            <div className="form-group">
              <label className="form-label">لمين؟ *</label>
              <select className="select" value={form.to_user} onChange={e => setForm({...form, to_user: e.target.value})}>
                <option value="">اختار عضو</option>
                {team.map(u => <option key={u.id} value={u.id}>{u.username}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">نوع الطلب *</label>
              <select className="select" value={form.type} onChange={e => setForm({...form, type: e.target.value})}>
                {TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="form-group">
              <label className="form-label">العنوان *</label>
              <input className="input" value={form.title} onChange={e => setForm({...form, title: e.target.value})} placeholder="مثلاً: تصميم بوست عن العرض الجديد" />
            </div>
            <div className="form-group">
              <label className="form-label">تفاصيل (اختياري)</label>
              <textarea className="textarea" value={form.description} onChange={e => setForm({...form, description: e.target.value})} style={{ minHeight: 60 }} />
            </div>
            <div className="grid2">
              <div className="form-group">
                <label className="form-label">تاريخ التسليم *</label>
                <input className="input" type="date" value={form.due_date} onChange={e => setForm({...form, due_date: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">ساعة التسليم *</label>
                <input className="input" type="time" value={form.due_time} onChange={e => setForm({...form, due_time: e.target.value})} />
              </div>
            </div>
            <div style={{ fontSize: 12, color: 'var(--text-3)', background: 'var(--red-soft)', padding: 10, borderRadius: 8 }}>
              ⚠️ قبل التسليم بساعتين، لو العضو ماسلّمش، التطبيق هيتقفل عليه لحد ما يسلّم.
            </div>
            <div className="modal-footer">
              <button className="btn" onClick={() => setModal(false)}>إلغاء</button>
              <button className="btn btn-primary" onClick={create}>إرسال</button>
            </div>
          </div>
        </div>
      )}

      {/* مودال تسليم */}
      {deliverModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setDeliverModal(null)}>
          <div className="modal">
            <div className="modal-title">تسليم: {deliverModal.title}</div>
            <div className="form-group">
              <label className="form-label">ملاحظة أو لينك التسليم (اختياري)</label>
              <textarea className="textarea" value={deliverNote} onChange={e => setDeliverNote(e.target.value)} placeholder="مثلاً: لينك الملفات على درايف..." />
            </div>
            <div className="modal-footer">
              <button className="btn" onClick={() => setDeliverModal(null)}>إلغاء</button>
              <button className="btn btn-primary" onClick={deliver}>تأكيد التسليم</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
