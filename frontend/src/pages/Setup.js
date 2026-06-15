import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

export default function Setup() {
  const navigate = useNavigate();
  const [form, setForm] = useState({ username: '', password: '', confirm: '' });
  const [error, setError] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubmit = async e => {
    e.preventDefault();
    if (form.password !== form.confirm) return setError('كلمة المرور مش متطابقة');
    setError(''); setLoading(true);
    try {
      await api.post('/auth/setup', { username: form.username, password: form.password });
      navigate('/login');
    } catch (err) {
      setError(err.response?.data?.error || 'حصل خطأ');
    } finally { setLoading(false); }
  };

  return (
    <div className="login-page">
      <div className="login-box fade-in">
        <div className="login-logo">
          <h1>✦ Client Manager</h1>
          <p>إعداد حساب المدير — لأول مرة بس</p>
        </div>
        {error && <div className="error-msg">{error}</div>}
        <form onSubmit={handleSubmit}>
          <div className="form-group">
            <label className="form-label">اسم المستخدم (Admin)</label>
            <input className="input" value={form.username} onChange={e => setForm({...form, username: e.target.value})} placeholder="admin" />
          </div>
          <div className="form-group">
            <label className="form-label">كلمة المرور</label>
            <input className="input" type="password" value={form.password} onChange={e => setForm({...form, password: e.target.value})} placeholder="••••••••" />
          </div>
          <div className="form-group">
            <label className="form-label">تأكيد كلمة المرور</label>
            <input className="input" type="password" value={form.confirm} onChange={e => setForm({...form, confirm: e.target.value})} placeholder="••••••••" />
          </div>
          <button className="btn btn-primary" style={{ width: '100%', justifyContent: 'center', marginTop: 8 }} disabled={loading}>
            {loading ? 'جاري الإنشاء...' : 'إنشاء الحساب'}
          </button>
        </form>
      </div>
    </div>
  );
}
