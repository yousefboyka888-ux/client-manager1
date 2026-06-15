import { useState, useEffect } from 'react';
import api from '../api';

const CATEGORIES = [
  { value: 'large_with_ads', label: 'باكيدجات كبيرة شاملة إعلانات' },
  { value: 'small_with_ads', label: 'باكيدجات صغيرة شاملة إعلانات' },
  { value: 'ads_only', label: 'إعلانات ممولة فقط' },
  { value: 'no_ads', label: 'باكيدجات بدون إعلانات' },
];

const CAT_SHORT = {
  large_with_ads: 'كبيرة بـ ممول',
  small_with_ads: 'صغيرة بـ ممول',
  ads_only: 'إعلانات فقط',
  no_ads: 'بدون ممول',
};

const emptyForm = { name: '', category: 'large_with_ads', price: '', original_price: '', includes_ads: true, ad_days: 0, ad_daily_rate: 161, details: [''] };

export default function Packages() {
  const [packages, setPackages] = useState([]);
  const [modal, setModal] = useState(null);
  const [form, setForm] = useState(emptyForm);
  const [loading, setLoading] = useState(true);
  const [activeTab, setActiveTab] = useState('large_with_ads');

  const load = () => api.get('/packages').then(r => setPackages(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const openAdd = () => { setForm(emptyForm); setModal('add'); };
  const openEdit = (pkg) => {
    setForm({
      ...pkg,
      details: Array.isArray(pkg.details) ? pkg.details : JSON.parse(pkg.details || '[]'),
      original_price: pkg.original_price || '',
    });
    setModal('edit');
  };

  const save = async () => {
    const payload = { ...form, details: form.details.filter(d => d.trim()) };
    if (modal === 'add') await api.post('/packages', payload);
    else await api.put(`/packages/${form.id}`, payload);
    setModal(null); load();
  };

  const del = async (id) => {
    if (!window.confirm('تعطّل الباكيدج ده؟')) return;
    await api.delete(`/packages/${id}`); load();
  };

  const addDetail = () => setForm({ ...form, details: [...form.details, ''] });
  const updateDetail = (i, v) => {
    const d = [...form.details]; d[i] = v; setForm({ ...form, details: d });
  };
  const removeDetail = (i) => {
    const d = form.details.filter((_, idx) => idx !== i); setForm({ ...form, details: d });
  };

  const countByCat = (cat) => packages.filter(p => p.category === cat).length;
  const visiblePackages = packages.filter(p => p.category === activeTab);

  const adCost = (pkg) => {
    const rate = parseFloat(pkg.ad_daily_rate || 0);
    const days = parseInt(pkg.ad_days || 0);
    return rate * days;
  };

  if (loading) return <div className="page"><div style={{ color: 'var(--text-2)', padding: 48 }}>جاري التحميل...</div></div>;

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">الباكيدجات</div>
          <div className="page-sub">{packages.length} باكيدج نشط</div>
        </div>
        <button className="btn btn-primary" onClick={openAdd}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          باكيدج جديد
        </button>
      </div>

      {/* تابات الأقسام */}
      <div className="pill-tabs" style={{ marginBottom: 20 }}>
        {CATEGORIES.map(cat => (
          <button key={cat.value} className={`pill-tab ${activeTab === cat.value ? 'active' : ''}`} onClick={() => setActiveTab(cat.value)}>
            {CAT_SHORT[cat.value]} ({countByCat(cat.value)})
          </button>
        ))}
      </div>

      {visiblePackages.length === 0 ? (
        <div className="empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M21 16V8a2 2 0 00-1-1.73l-7-4a2 2 0 00-2 0l-7 4A2 2 0 003 8v8a2 2 0 001 1.73l7 4a2 2 0 002 0l7-4A2 2 0 0021 16z"/></svg>
          <h3>مفيش باكيدجات في القسم ده</h3>
          <p>اضغط "باكيدج جديد" وأضف واحد</p>
        </div>
      ) : (
        <div>
          {visiblePackages.map(pkg => {
            const cost = adCost(pkg);
            const net = parseFloat(pkg.price) - cost;
            return (
              <div key={pkg.id} className="card" style={{ marginBottom: 10 }}>
                <div style={{ display: 'flex', alignItems: 'flex-start', gap: 10, justifyContent: 'space-between' }}>
                  <div style={{ flex: 1 }}>
                    <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6 }}>
                      <div style={{ fontWeight: 700, fontSize: 15 }}>{pkg.name}</div>
                    </div>
                    <div style={{ display: 'flex', gap: 16, fontSize: 13, flexWrap: 'wrap' }}>
                      <span style={{ color: 'var(--green)', fontWeight: 600 }}>{parseFloat(pkg.price).toLocaleString()} جنيه</span>
                      {pkg.original_price && <span style={{ color: 'var(--text-3)', textDecoration: 'line-through' }}>{parseFloat(pkg.original_price).toLocaleString()} جنيه</span>}
                      {pkg.includes_ads && <span style={{ color: 'var(--amber)' }}>📢 {pkg.ad_days} يوم × {pkg.ad_daily_rate} = {cost.toLocaleString()} جنيه</span>}
                      <span style={{ color: 'var(--accent-2)', fontWeight: 600 }}>صافي: {net.toLocaleString()} جنيه</span>
                    </div>
                    {pkg.details && (() => {
                      const d = Array.isArray(pkg.details) ? pkg.details : JSON.parse(pkg.details || '[]');
                      return d.length > 0 && (
                        <div style={{ marginTop: 8, display: 'flex', flexWrap: 'wrap', gap: 6 }}>
                          {d.map((item, i) => <span key={i} className="badge badge-gray" style={{ fontSize: 11 }}>{item}</span>)}
                        </div>
                      );
                    })()}
                  </div>
                  <div style={{ display: 'flex', gap: 6, flexShrink: 0 }}>
                    <button className="btn btn-ghost btn-sm" onClick={() => openEdit(pkg)}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><path d="M11 4H4a2 2 0 00-2 2v14a2 2 0 002 2h14a2 2 0 002-2v-7"/><path d="M18.5 2.5a2.121 2.121 0 013 3L12 15l-4 1 1-4 9.5-9.5z"/></svg>
                      تعديل
                    </button>
                    <button className="btn btn-danger btn-sm" onClick={() => del(pkg.id)}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
                    </button>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      )}

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal" style={{ maxWidth: 520, maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="modal-title">{modal === 'add' ? 'باكيدج جديد' : 'تعديل الباكيدج'}</div>

            <div className="form-group">
              <label className="form-label">اسم الباكيدج *</label>
              <input className="input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="مثلاً: Starter Package" autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label">الفئة *</label>
              <select className="select" value={form.category} onChange={e => setForm({...form, category: e.target.value})}>
                {CATEGORIES.map(c => <option key={c.value} value={c.value}>{c.label}</option>)}
              </select>
            </div>
            <div className="grid2">
              <div className="form-group">
                <label className="form-label">السعر (جنيه) *</label>
                <input className="input" type="number" value={form.price} onChange={e => setForm({...form, price: e.target.value})} placeholder="4850" />
              </div>
              <div className="form-group">
                <label className="form-label">السعر الأصلي (اختياري)</label>
                <input className="input" type="number" value={form.original_price} onChange={e => setForm({...form, original_price: e.target.value})} placeholder="6900" />
              </div>
            </div>

            <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
              <input type="checkbox" id="inc-ads" checked={form.includes_ads} onChange={e => setForm({...form, includes_ads: e.target.checked})} style={{ width: 'auto' }} />
              <label htmlFor="inc-ads" style={{ fontSize: 13, color: 'var(--text)', margin: 0, cursor: 'pointer' }}>شامل إعلانات ممولة</label>
            </div>

            {form.includes_ads && (
              <div className="grid2">
                <div className="form-group">
                  <label className="form-label">عدد أيام الإعلان</label>
                  <input className="input" type="number" value={form.ad_days} onChange={e => setForm({...form, ad_days: e.target.value})} />
                </div>
                <div className="form-group">
                  <label className="form-label">تكلفة اليوم (جنيه)</label>
                  <input className="input" type="number" value={form.ad_daily_rate} onChange={e => setForm({...form, ad_daily_rate: e.target.value})} />
                </div>
              </div>
            )}

            {form.includes_ads && form.price && (
              <div style={{ background: 'var(--surface-2)', borderRadius: 6, padding: 10, marginBottom: 14, fontSize: 13 }}>
                <div style={{ display: 'flex', justifyContent: 'space-between', marginBottom: 4 }}>
                  <span style={{ color: 'var(--text-2)' }}>تكلفة الإعلانات</span>
                  <span style={{ color: 'var(--amber)' }}>{(form.ad_days * form.ad_daily_rate).toLocaleString()} جنيه</span>
                </div>
                <div style={{ display: 'flex', justifyContent: 'space-between', fontWeight: 600 }}>
                  <span style={{ color: 'var(--text-2)' }}>صافي الربح</span>
                  <span style={{ color: 'var(--green)' }}>{(form.price - form.ad_days * form.ad_daily_rate).toLocaleString()} جنيه</span>
                </div>
              </div>
            )}

            <div className="form-group">
              <label className="form-label" style={{ marginBottom: 8 }}>محتويات الباكيدج</label>
              {form.details.map((d, i) => (
                <div key={i} style={{ display: 'flex', gap: 6, marginBottom: 6 }}>
                  <input className="input" value={d} onChange={e => updateDetail(i, e.target.value)} placeholder={`عنصر ${i + 1}`} />
                  <button className="btn btn-danger btn-icon btn-sm" onClick={() => removeDetail(i)}>✕</button>
                </div>
              ))}
              <button className="btn btn-ghost btn-sm" onClick={addDetail} style={{ marginTop: 4 }}>+ إضافة عنصر</button>
            </div>

            <div className="modal-footer">
              <button className="btn" onClick={() => setModal(null)}>إلغاء</button>
              <button className="btn btn-primary" onClick={save}>حفظ</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
