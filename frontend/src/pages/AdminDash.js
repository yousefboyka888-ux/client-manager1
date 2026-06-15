import { useState, useEffect } from 'react';
import api from '../api';

const MONTHS_AR = ['يناير','فبراير','مارس','أبريل','مايو','يونيو','يوليو','أغسطس','سبتمبر','أكتوبر','نوفمبر','ديسمبر'];

export default function AdminDash() {
  const now = new Date();
  const [month, setMonth] = useState(now.getMonth() + 1);
  const [year, setYear] = useState(now.getFullYear());
  const [profit, setProfit] = useState(null);
  const [costs, setCosts] = useState([]);
  const [clients, setClients] = useState([]);
  const [costModal, setCostModal] = useState(false);
  const [costForm, setCostForm] = useState({ label: '', amount: '' });
  const [loading, setLoading] = useState(true);

  const load = async () => {
    setLoading(true);
    try {
      const [p, c, cl] = await Promise.all([
        api.get(`/costs/profit?month=${month}&year=${year}`),
        api.get(`/costs?month=${month}&year=${year}`),
        api.get('/clients'),
      ]);
      setProfit(p.data); setCosts(c.data); setClients(cl.data);
    } finally { setLoading(false); }
  };

  useEffect(() => { load(); }, [month, year]);

  const addCost = async () => {
    if (!costForm.label || !costForm.amount) return;
    await api.post('/costs', { ...costForm, month, year });
    setCostForm({ label: '', amount: '' }); setCostModal(false); load();
  };

  const delCost = async (id) => {
    await api.delete(`/costs/${id}`); load();
  };

  // عملاء الشهر الحالي
  const monthClients = clients.filter(c => {
    if (!c.package_start_date) return false;
    const d = new Date(c.package_start_date);
    return d.getMonth() + 1 === month && d.getFullYear() === year;
  });

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">صافي الربح</div>
          <div className="page-sub">الإيرادات والتكاليف وصافي الربح</div>
        </div>
        <div style={{ display: 'flex', gap: 8 }}>
          <select className="select" style={{ width: 'auto' }} value={month} onChange={e => setMonth(parseInt(e.target.value))}>
            {MONTHS_AR.map((m, i) => <option key={i+1} value={i+1}>{m}</option>)}
          </select>
          <select className="select" style={{ width: 'auto' }} value={year} onChange={e => setYear(parseInt(e.target.value))}>
            {[2024,2025,2026,2027].map(y => <option key={y}>{y}</option>)}
          </select>
        </div>
      </div>

      {loading ? (
        <div style={{ color: 'var(--text-2)', padding: 48 }}>جاري التحميل...</div>
      ) : profit && (
        <>
          {/* KPI Cards */}
          <div className="stats" style={{ gridTemplateColumns: 'repeat(auto-fit, minmax(140px,1fr))', marginBottom: 24 }}>
            <div className="stat">
              <div className="stat-val" style={{ color: 'var(--accent-2)' }}>{profit.client_count}</div>
              <div className="stat-lbl">عميل هذا الشهر</div>
            </div>
            <div className="stat">
              <div className="stat-val" style={{ color: 'var(--green)', fontSize: 18 }}>{parseFloat(profit.revenue).toLocaleString()}</div>
              <div className="stat-lbl">جنيه إيرادات</div>
            </div>
            <div className="stat">
              <div className="stat-val" style={{ color: 'var(--amber)', fontSize: 18 }}>{(parseFloat(profit.ads_cost) + parseFloat(profit.manual_ads || 0)).toLocaleString()}</div>
              <div className="stat-lbl">جنيه تكلفة إعلانات</div>
            </div>
            <div className="stat">
              <div className="stat-val" style={{ color: 'var(--red)', fontSize: 18 }}>{parseFloat(profit.other_costs).toLocaleString()}</div>
              <div className="stat-lbl">جنيه تكاليف أخرى</div>
            </div>
            <div className="stat" style={{ background: profit.net_profit >= 0 ? 'rgba(16,185,129,0.08)' : 'rgba(239,68,68,0.08)', border: `1px solid ${profit.net_profit >= 0 ? 'rgba(16,185,129,0.3)' : 'rgba(239,68,68,0.3)'}` }}>
              <div className="stat-val" style={{ color: profit.net_profit >= 0 ? 'var(--green)' : 'var(--red)', fontSize: 18 }}>
                {parseFloat(profit.net_profit).toLocaleString()}
              </div>
              <div className="stat-lbl">جنيه صافي الربح</div>
            </div>
          </div>

          {/* Profit breakdown */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ fontWeight: 600, marginBottom: 14 }}>تفصيل الحساب — {MONTHS_AR[month-1]} {year}</div>
            <div className="tax-box" style={{ marginTop: 0 }}>
              <div className="tax-line"><span>إجمالي الإيرادات</span><span style={{ color: 'var(--green)', fontWeight: 600 }}>{parseFloat(profit.revenue).toLocaleString()} جنيه</span></div>
              <div className="tax-line"><span>تكلفة إعلانات الباكيدجات</span><span style={{ color: 'var(--amber)' }}>- {parseFloat(profit.ads_cost).toLocaleString()} جنيه</span></div>
              {parseFloat(profit.manual_ads) > 0 && <div className="tax-line"><span>إعلانات يدوية</span><span style={{ color: 'var(--amber)' }}>- {parseFloat(profit.manual_ads).toLocaleString()} جنيه</span></div>}
              <div className="tax-line"><span>التكاليف الأخرى</span><span style={{ color: 'var(--red)' }}>- {parseFloat(profit.other_costs).toLocaleString()} جنيه</span></div>
              <div className="tax-line total" style={{ color: profit.net_profit >= 0 ? 'var(--green)' : 'var(--red)' }}>
                <span>صافي الربح</span>
                <span>{parseFloat(profit.net_profit).toLocaleString()} جنيه</span>
              </div>
            </div>
          </div>

          {/* Costs management */}
          <div className="card" style={{ marginBottom: 20 }}>
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
              <div style={{ fontWeight: 600 }}>التكاليف الأخرى</div>
              <button className="btn btn-primary btn-sm" onClick={() => setCostModal(true)}>+ إضافة</button>
            </div>
            {costs.length === 0 ? (
              <div style={{ color: 'var(--text-3)', fontSize: 13, padding: '8px 0' }}>مفيش تكاليف لهذا الشهر</div>
            ) : costs.map(c => (
              <div key={c.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '8px 0', borderBottom: '1px solid var(--border)' }}>
                <span style={{ fontSize: 13 }}>{c.label}</span>
                <div style={{ display: 'flex', gap: 8, alignItems: 'center' }}>
                  <span style={{ fontWeight: 600, color: 'var(--red)' }}>{parseFloat(c.amount).toLocaleString()} جنيه</span>
                  <button className="btn btn-danger btn-icon btn-sm" onClick={() => delCost(c.id)}>
                    <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
                  </button>
                </div>
              </div>
            ))}
          </div>

          {/* Clients this month */}
          <div style={{ fontWeight: 600, marginBottom: 12 }}>عملاء {MONTHS_AR[month-1]} ({monthClients.length})</div>
          {monthClients.length === 0 ? (
            <div style={{ color: 'var(--text-3)', fontSize: 13 }}>مفيش عملاء مسجلين لهذا الشهر</div>
          ) : monthClients.map(c => {
            const pkgName = c.package_id ? c.package_name : c.custom_package_name || 'Custom Package';
            const pkgPrice = c.package_id ? parseFloat(c.package_price || 0) : parseFloat(c.custom_package_price || 0);
            const adCost = c.package_id
              ? (parseFloat(c.package_ad_daily_rate || 0) * parseInt(c.package_ad_days || 0))
              : (c.custom_package_includes_ads ? parseFloat(c.custom_package_ad_budget || 0) : 0);
            return (
              <div key={c.id} className="card" style={{ marginBottom: 8 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start' }}>
                  <div>
                    <div style={{ fontWeight: 600 }}>{c.name}</div>
                    <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 3 }}>{pkgName}</div>
                  </div>
                  <div style={{ textAlign: 'left' }}>
                    <div style={{ fontWeight: 600, color: 'var(--green)' }}>{pkgPrice.toLocaleString()} جنيه</div>
                    {adCost > 0 && <div style={{ fontSize: 11, color: 'var(--amber)' }}>إعلانات: {adCost.toLocaleString()} جنيه</div>}
                    <div style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent-2)' }}>صافي: {(pkgPrice - adCost).toLocaleString()} جنيه</div>
                  </div>
                </div>
              </div>
            );
          })}
        </>
      )}

      {costModal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setCostModal(false)}>
          <div className="modal">
            <div className="modal-title">إضافة تكلفة</div>
            <div className="form-group">
              <label className="form-label">البند *</label>
              <input className="input" value={costForm.label} onChange={e => setCostForm({...costForm, label: e.target.value})} placeholder="مثلاً: إيجار المكتب" autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label">المبلغ (جنيه) *</label>
              <input className="input" type="number" value={costForm.amount} onChange={e => setCostForm({...costForm, amount: e.target.value})} placeholder="5000" />
            </div>
            <div className="modal-footer">
              <button className="btn" onClick={() => setCostModal(false)}>إلغاء</button>
              <button className="btn btn-primary" onClick={addCost}>إضافة</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
