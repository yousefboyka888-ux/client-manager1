import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import api from '../api';

export default function Dashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [adsSummary, setAdsSummary] = useState([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    api.get('/clients').then(r => setClients(r.data)).catch(() => setClients([]));
    api.get('/ads/summary').then(r => setAdsSummary(r.data)).catch(() => setAdsSummary([]))
      .finally(() => setLoading(false));
  }, []);

  const totalTasks = clients.reduce((s, c) => s + parseInt(c.task_count || 0), 0);
  const doneTasks = clients.reduce((s, c) => s + parseInt(c.done_count || 0), 0);
  const totalBudget = adsSummary.reduce((s, a) => s + parseFloat(a.total_budget || 0), 0);
  const totalTax = adsSummary.reduce((s, a) => s + parseFloat(a.total_tax || 0), 0);

  if (loading) return <div className="page"><div style={{ color: 'var(--text-2)', padding: 48 }}>جاري التحميل...</div></div>;

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">أهلاً {user?.username} 👋</div>
          <div className="page-sub">نظرة عامة على الشغل</div>
        </div>
      </div>

      <div className="stats">
        <div className="stat">
          <div className="stat-val" style={{ color: 'var(--accent-2)' }}>{clients.length}</div>
          <div className="stat-lbl">عميل</div>
        </div>
        <div className="stat">
          <div className="stat-val">{totalTasks}</div>
          <div className="stat-lbl">تاسك إجمالي</div>
        </div>
        <div className="stat">
          <div className="stat-val" style={{ color: 'var(--green)' }}>{doneTasks}</div>
          <div className="stat-lbl">تاسك خلص</div>
        </div>
        <div className="stat">
          <div className="stat-val" style={{ color: 'var(--amber)' }}>{totalTasks - doneTasks}</div>
          <div className="stat-lbl">باقي</div>
        </div>
      </div>

      {totalBudget > 0 && (
        <div className="card" style={{ marginBottom: 24 }}>
          <div style={{ fontWeight: 600, marginBottom: 12 }}>💰 ملخص الإعلانات</div>
          <div className="tax-box" style={{ marginTop: 0 }}>
            <div className="tax-line"><span>إجمالي ميزانية الإعلانات</span><span>{totalBudget.toLocaleString('ar-EG', { maximumFractionDigits: 2 })} جنيه</span></div>
            <div className="tax-line"><span>الضريبة 14%</span><span style={{ color: 'var(--red)' }}>{totalTax.toLocaleString('ar-EG', { maximumFractionDigits: 2 })} جنيه</span></div>
            <div className="tax-line total"><span>الإجمالي الكلي بعد الضريبة</span><span style={{ color: 'var(--indigo)' }}>{(totalBudget + totalTax).toLocaleString('ar-EG', { maximumFractionDigits: 2 })} جنيه</span></div>
          </div>
        </div>
      )}

      <div style={{ fontWeight: 600, marginBottom: 12 }}>العملاء الحاليين</div>
      {clients.length === 0 ? (
        <div className="empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
          <h3>مفيش عملاء لسه</h3>
          <p>روح تبويب العملاء وأضف أول عميل</p>
        </div>
      ) : clients.map(c => {
        const total = parseInt(c.task_count || 0);
        const done = parseInt(c.done_count || 0);
        const pct = total ? Math.round(done / total * 100) : 0;
        return (
          <div key={c.id} className="card card-hover" onClick={() => navigate(`/clients/${c.id}`)}>
            <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 10 }}>
              <div style={{ fontWeight: 600 }}>{c.name}</div>
              <span className={`badge ${pct === 100 ? 'badge-green' : pct > 0 ? 'badge-accent' : 'badge-gray'}`}>{pct}%</span>
            </div>
            {c.plan && <div style={{ fontSize: 12, color: 'var(--text-3)', marginBottom: 8 }}>{c.plan}</div>}
            <div className="progress"><div className="progress-fill" style={{ width: `${pct}%` }} /></div>
            <div style={{ display: 'flex', gap: 12, marginTop: 8, fontSize: 12, color: 'var(--text-2)' }}>
              <span>✅ {done}/{total} تاسك</span>
              {parseInt(c.ads_count) > 0 && <span>📢 {c.ads_count} إعلان</span>}
            </div>
          </div>
        );
      })}
    </div>
  );
}
