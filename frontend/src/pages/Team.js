import { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import api from '../api';
import { roleLabel, roleBadge, ROLES } from '../roles';

const AV = ['av-accent','av-green','av-amber','av-indigo','av-purple'];

export default function Team() {
  const { user } = useAuth();
  const [users, setUsers] = useState([]);
  const [modal, setModal] = useState(false);
  const [editUser, setEditUser] = useState(null);
  const [form, setForm] = useState({ username: '', password: '', role: 'content_creator' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const load = () => api.get('/auth/users').then(r => setUsers(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const add = async () => {
    setError('');
    if (!form.username || !form.password) return setError('الحقلين مطلوبين');
    try {
      setSaving(true);
      await api.post('/auth/register', form);
      setForm({ username: '', password: '', role: 'content_creator' }); setModal(false); load();
    } catch (e) {
      setError(e.response?.data?.error || 'حصل خطأ');
    } finally { setSaving(false); }
  };

  const changeRole = async (newRole) => {
    setError('');
    try {
      setSaving(true);
      await api.patch(`/auth/users/${editUser.id}/role`, { role: newRole });
      setEditUser(null); load();
    } catch (e) {
      setError(e.response?.data?.error || 'حصل خطأ');
    } finally { setSaving(false); }
  };

  const del = async id => {
    if (!window.confirm('تمسح اليوزر ده؟')) return;
    await api.delete(`/auth/users/${id}`); load();
  };

  if (loading) return <div className="page"><div style={{ color: 'var(--text-2)', padding: 48 }}>جاري التحميل...</div></div>;

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">الفريق</div>
          <div className="page-sub">{users.length} عضو</div>
        </div>
        <button className="btn btn-primary" onClick={() => { setForm({ username:'', password:'', role:'content_creator' }); setError(''); setModal(true); }}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          عضو جديد
        </button>
      </div>

      {users.map((u, i) => (
        <div key={u.id} className="card" style={{ display: 'flex', alignItems: 'center', gap: 13 }}>
          <div className={`avatar ${AV[i % AV.length]}`} style={{ width: 42, height: 42, fontSize: 15 }}>
            {u.username.slice(0,2).toUpperCase()}
          </div>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ fontWeight: 700, fontSize: 15 }}>{u.username}{u.id === user.id && <span style={{ fontSize: 11, color: 'var(--text-3)', fontWeight: 400 }}> (أنت)</span>}</div>
            <div style={{ fontSize: 11.5, color: 'var(--text-3)', marginTop: 2 }}>
              انضم {new Date(u.created_at).toLocaleDateString('ar-EG')}
            </div>
          </div>
          <span className={`badge ${roleBadge(u.role)}`}>{roleLabel(u.role)}</span>
          <button className="btn btn-ghost btn-sm" onClick={() => { setEditUser(u); setError(''); }}>
            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
            تعديل الدور
          </button>
          {u.id !== user.id && (
            <button className="btn btn-danger btn-icon btn-sm" onClick={() => del(u.id)}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
            </button>
          )}
        </div>
      ))}

      {/* مودال إضافة عضو */}
      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal">
            <div className="modal-title">عضو جديد</div>
            {error && <div className="error-msg">{error}</div>}
            <div className="form-group">
              <label className="form-label">اسم المستخدم *</label>
              <input className="input" value={form.username} onChange={e => setForm({...form, username: e.target.value})} placeholder="username" autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label">كلمة المرور *</label>
              <input className="input" type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} placeholder="••••••••" />
            </div>
            <div className="form-group">
              <label className="form-label">الدور</label>
              <select className="select" value={form.role} onChange={e => setForm({...form, role: e.target.value})}>
                <option value="content_creator">كونتنت كريتور</option>
                <option value="media_buyer">ميديا باير</option>
                <option value="moderator">مودريتور</option>
                <option value="admin">مدير</option>
              </select>
            </div>
            <div className="modal-footer">
              <button className="btn" onClick={() => { setModal(false); setError(''); }}>إلغاء</button>
              <button className="btn btn-primary" onClick={add} disabled={saving}>{saving ? 'جاري...' : 'إضافة'}</button>
            </div>
          </div>
        </div>
      )}

      {/* مودال تعديل الدور */}
      {editUser && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setEditUser(null)}>
          <div className="modal">
            <div className="modal-title">تعديل دور: {editUser.username}</div>
            {error && <div className="error-msg">{error}</div>}
            <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
              {Object.entries(ROLES).map(([key, val]) => (
                <button
                  key={key}
                  onClick={() => changeRole(key)}
                  disabled={saving}
                  style={{
                    display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                    padding: '14px 16px', borderRadius: 'var(--radius-sm)',
                    border: `1px solid ${editUser.role === key ? 'var(--accent)' : 'var(--border-2)'}`,
                    background: editUser.role === key ? 'var(--accent-soft)' : 'var(--bg-2)',
                    color: 'var(--text)', cursor: 'pointer', fontFamily: 'inherit', fontSize: 14, fontWeight: 600,
                    transition: 'all 0.18s',
                  }}
                >
                  <span>{val.label}</span>
                  {editUser.role === key && <span style={{ color: 'var(--accent-2)', fontSize: 13 }}>الحالي ✓</span>}
                </button>
              ))}
            </div>
            <div className="modal-footer">
              <button className="btn" onClick={() => setEditUser(null)}>إغلاق</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
