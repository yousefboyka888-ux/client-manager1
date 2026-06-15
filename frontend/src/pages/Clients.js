import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import api from '../api';

const CAT_LABELS = {
  large_with_ads: 'كبير شامل إعلانات',
  small_with_ads: 'صغير شامل إعلانات',
  ads_only: 'إعلانات فقط',
  no_ads: 'بدون إعلانات',
};

const CAT_SHORT = {
  large_with_ads: 'كبيرة بـ ممول',
  small_with_ads: 'صغيرة بـ ممول',
  ads_only: 'إعلانات فقط',
  no_ads: 'بدون ممول',
};

const CAT_ORDER = ['large_with_ads', 'small_with_ads', 'ads_only', 'no_ads'];

const emptyForm = {
  name: '', plan: '',
  package_id: '', package_start_date: new Date().toISOString().split('T')[0],
  is_custom: false,
  custom_package_name: '', custom_package_price: '',
  custom_package_includes_ads: false, custom_package_ad_days: 0, custom_package_ad_budget: 0,
  custom_package_details: '',
};

export default function Clients() {
  const navigate = useNavigate();
  const [clients, setClients] = useState([]);
  const [packages, setPackages] = useState([]);
  const [modal, setModal] = useState(false);
  const [form, setForm] = useState(emptyForm);
  const [pkgTab, setPkgTab] = useState('large_with_ads');
  const [loading, setLoading] = useState(true);

  const load = () => Promise.all([api.get('/clients'), api.get('/packages')])
    .then(([c, p]) => { setClients(c.data); setPackages(p.data); })
    .finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const [saving, setSaving] = useState(false);
  const [errorMsg, setErrorMsg] = useState('');

  const add = async () => {
    setErrorMsg('');
    if (!form.name.trim()) { setErrorMsg('اكتب اسم العميل الأول'); return; }
    const payload = form.is_custom
      ? { name: form.name, plan: form.plan, package_start_date: form.package_start_date,
          custom_package_name: form.custom_package_name || 'Custom Package',
          custom_package_price: form.custom_package_price || 0,
          custom_package_includes_ads: form.custom_package_includes_ads,
          custom_package_ad_days: form.custom_package_ad_days || 0,
          custom_package_ad_budget: form.custom_package_ad_budget || 0,
          custom_package_details: form.custom_package_details }
      : { name: form.name, plan: form.plan, package_id: form.package_id || null, package_start_date: form.package_start_date };
    try {
      setSaving(true);
      await api.post('/clients', payload);
      setForm(emptyForm); setModal(false); load();
    } catch (e) {
      setErrorMsg(e.response?.data?.error || 'حصل خطأ، حاول تاني');
    } finally {
      setSaving(false);
    }
  };

  const del = async (id, e) => {
    e.stopPropagation();
    if (!window.confirm('تمسح العميل ده وكل بياناته؟')) return;
    await api.delete(`/clients/${id}`); load();
  };

  const selectedPkg = packages.find(p => p.id === parseInt(form.package_id));

  if (loading) return <div className="page"><div style={{ color: 'var(--text-2)', padding: 48 }}>جاري التحميل...</div></div>;

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">العملاء</div>
          <div className="page-sub">{clients.length} عميل</div>
        </div>
        <button className="btn btn-primary" onClick={() => setModal(true)}>
          <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5"><line x1="12" y1="5" x2="12" y2="19"/><line x1="5" y1="12" x2="19" y2="12"/></svg>
          عميل جديد
        </button>
      </div>

      {clients.length === 0 ? (
        <div className="empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><path d="M17 21v-2a4 4 0 00-4-4H5a4 4 0 00-4 4v2"/><circle cx="9" cy="7" r="4"/></svg>
          <h3>لسه مفيش عملاء</h3>
          <button className="btn btn-primary" style={{ margin: '16px auto 0', display: 'flex' }} onClick={() => setModal(true)}>إضافة عميل</button>
        </div>
      ) : clients.map((c) => {
        const total = parseInt(c.task_count || 0);
        const done = parseInt(c.done_count || 0);
        const cpTotal = parseInt(c.checkpoint_count || 0);
        const cpDone = parseInt(c.checkpoint_done || 0);
        const pct = total ? Math.round(done / total * 100) : 0;
        const pkgName = c.package_id ? c.package_name : c.custom_package_name || null;
        const pkgCat = c.package_id ? CAT_LABELS[c.package_category] : 'Custom Package';
        return (
          <div key={c.id} className="card card-hover" onClick={() => navigate(`/clients/${c.id}`)}>
            <div style={{ display: 'flex', alignItems: 'flex-start', gap: 12 }}>
              <div className="avatar av-accent" style={{ width: 38, height: 38, fontSize: 13, flexShrink: 0 }}>
                {c.name.slice(0,2)}
              </div>
              <div style={{ flex: 1, minWidth: 0 }}>
                <div style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', gap: 8 }}>
                  <div style={{ fontWeight: 600, fontSize: 15 }}>{c.name}</div>
                  <div style={{ display: 'flex', gap: 6, alignItems: 'center' }}>
                    <span className={`badge ${pct === 100 ? 'badge-green' : pct > 0 ? 'badge-accent' : 'badge-gray'}`}>{pct}%</span>
                    <button className="btn btn-danger btn-icon btn-sm" onClick={e => del(c.id, e)}>
                      <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
                    </button>
                  </div>
                </div>
                {pkgName && (
                  <div style={{ display: 'flex', gap: 6, marginTop: 4, alignItems: 'center' }}>
                    <span className="badge badge-accent" style={{ fontSize: 11 }}>{pkgName}</span>
                    <span className="badge badge-gray" style={{ fontSize: 10 }}>{pkgCat}</span>
                  </div>
                )}
                <div className="progress" style={{ marginTop: 8 }}><div className="progress-fill" style={{ width: `${pct}%` }} /></div>
                <div style={{ display: 'flex', gap: 14, marginTop: 6, fontSize: 12, color: 'var(--text-2)', flexWrap: 'wrap' }}>
                  <span>تاسك {done}/{total}</span>
                  {cpTotal > 0 && <span>checkpoint {cpDone}/{cpTotal}</span>}
                  {parseInt(c.ads_count) > 0 && <span>إعلان {c.ads_count}</span>}
                </div>
              </div>
            </div>
          </div>
        );
      })}

      {modal && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(false)}>
          <div className="modal" style={{ maxWidth: 480, maxHeight: '90vh', overflowY: 'auto' }}>
            <div className="modal-title">عميل جديد</div>
            <div className="form-group">
              <label className="form-label">اسم العميل *</label>
              <input className="input" value={form.name} onChange={e => setForm({...form, name: e.target.value})} placeholder="مثلاً: شركة النور" autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label">ملاحظات (اختياري)</label>
              <input className="input" value={form.plan} onChange={e => setForm({...form, plan: e.target.value})} placeholder="أي ملاحظات" />
            </div>
            <div className="form-group">
              <label className="form-label">تاريخ بداية الباكيدج</label>
              <input className="input" type="date" value={form.package_start_date} onChange={e => setForm({...form, package_start_date: e.target.value})} />
            </div>

            <div style={{ display: 'flex', gap: 4, background: 'var(--surface-2)', borderRadius: 8, padding: 3, marginBottom: 14, width: 'fit-content' }}>
              {[['false','باكيدج موجود'],['true','Custom Package']].map(([val, lbl]) => (
                <button key={val} style={{ padding: '6px 14px', borderRadius: 6, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 500,
                  background: String(form.is_custom) === val ? 'var(--surface)' : 'transparent',
                  color: String(form.is_custom) === val ? 'var(--text)' : 'var(--text-2)',
                  boxShadow: String(form.is_custom) === val ? '0 0 0 0.5px var(--border)' : 'none'
                }} onClick={() => setForm({...form, is_custom: val === 'true'})}>{lbl}</button>
              ))}
            </div>

            {!form.is_custom ? (
              <div className="form-group">
                <label className="form-label">اختر الباكيدج</label>

                {/* تابات أقسام الباكيدجات */}
                <div className="pill-tabs" style={{ marginBottom: 12, flexWrap: 'wrap' }}>
                  {CAT_ORDER.map(cat => {
                    const count = packages.filter(p => p.category === cat).length;
                    if (count === 0) return null;
                    return (
                      <button key={cat} type="button" className={`pill-tab ${pkgTab === cat ? 'active' : ''}`} onClick={() => setPkgTab(cat)}>
                        {CAT_SHORT[cat]} ({count})
                      </button>
                    );
                  })}
                </div>

                {/* باكيدجات القسم المختار كأزرار */}
                <div style={{ display: 'flex', flexDirection: 'column', gap: 8 }}>
                  {packages.filter(p => p.category === pkgTab).length === 0 ? (
                    <div style={{ color: 'var(--text-3)', fontSize: 13, padding: 8 }}>مفيش باكيدجات في القسم ده</div>
                  ) : packages.filter(p => p.category === pkgTab).map(p => (
                    <button
                      key={p.id}
                      type="button"
                      onClick={() => setForm({ ...form, package_id: String(p.id) })}
                      style={{
                        display: 'flex', alignItems: 'center', justifyContent: 'space-between',
                        padding: '12px 14px', borderRadius: 'var(--radius-sm)', cursor: 'pointer',
                        border: `1px solid ${String(form.package_id) === String(p.id) ? 'var(--accent)' : 'var(--border-2)'}`,
                        background: String(form.package_id) === String(p.id) ? 'var(--accent-soft)' : 'var(--bg-2)',
                        color: 'var(--text)', fontFamily: 'inherit', textAlign: 'right', transition: 'all 0.18s',
                      }}
                    >
                      <span style={{ fontWeight: 600, fontSize: 13.5 }}>{p.name}</span>
                      <span style={{ color: 'var(--green)', fontWeight: 700, fontSize: 13 }}>{parseFloat(p.price).toLocaleString()} ج</span>
                    </button>
                  ))}
                </div>

                {selectedPkg && (
                  <div style={{ marginTop: 12, background: 'var(--surface-2)', borderRadius: 8, padding: 12, fontSize: 12, border: '1px solid var(--accent-soft)' }}>
                    <div style={{ fontWeight: 700, marginBottom: 6, color: 'var(--accent-2)' }}>✓ المختار: {selectedPkg.name}</div>
                    <div style={{ color: 'var(--green)', fontWeight: 600, marginBottom: 4 }}>
                      {parseFloat(selectedPkg.price).toLocaleString()} جنيه / شهر
                    </div>
                    {selectedPkg.includes_ads && (
                      <div style={{ color: 'var(--amber)', marginBottom: 4 }}>
                        📢 شامل {selectedPkg.ad_days} يوم إعلان ممول — هيظهر في تاب الإعلانات
                      </div>
                    )}
                    {(() => {
                      const d = Array.isArray(selectedPkg.details) ? selectedPkg.details : JSON.parse(selectedPkg.details || '[]');
                      return <div style={{ marginTop: 8, color: 'var(--text-2)' }}>📋 هيتعمل {d.length} بند شغل تلقائياً كتاسكات</div>;
                    })()}
                  </div>
                )}
              </div>
            ) : (
              <>
                <div className="form-group">
                  <label className="form-label">اسم الباكيدج</label>
                  <input className="input" value={form.custom_package_name} onChange={e => setForm({...form, custom_package_name: e.target.value})} placeholder="Custom Package" />
                </div>
                <div className="form-group">
                  <label className="form-label">السعر (جنيه)</label>
                  <input className="input" type="number" value={form.custom_package_price} onChange={e => setForm({...form, custom_package_price: e.target.value})} />
                </div>
                <div className="form-group" style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                  <input type="checkbox" id="cust-ads" checked={form.custom_package_includes_ads} onChange={e => setForm({...form, custom_package_includes_ads: e.target.checked})} style={{ width: 'auto' }} />
                  <label htmlFor="cust-ads" style={{ fontSize: 13, color: 'var(--text)', margin: 0, cursor: 'pointer' }}>شامل إعلانات ممولة</label>
                </div>
                {form.custom_package_includes_ads && (
                  <div className="grid2">
                    <div className="form-group">
                      <label className="form-label">أيام الإعلان</label>
                      <input className="input" type="number" value={form.custom_package_ad_days} onChange={e => setForm({...form, custom_package_ad_days: e.target.value})} />
                    </div>
                    <div className="form-group">
                      <label className="form-label">ميزانية الإعلان (جنيه)</label>
                      <input className="input" type="number" value={form.custom_package_ad_budget} onChange={e => setForm({...form, custom_package_ad_budget: e.target.value})} />
                    </div>
                  </div>
                )}
                <div className="form-group">
                  <label className="form-label">محتويات الباكيدج</label>
                  <textarea className="textarea" value={form.custom_package_details} onChange={e => setForm({...form, custom_package_details: e.target.value})} placeholder="مثلاً: 10 تصاميم + 2 فيديو + ..." />
                </div>
              </>
            )}

            {errorMsg && <div className="error-msg">{errorMsg}</div>}
            <div className="modal-footer">
              <button className="btn" onClick={() => { setModal(false); setErrorMsg(''); }}>إلغاء</button>
              <button className="btn btn-primary" onClick={add} disabled={saving}>{saving ? 'جاري الحفظ...' : 'إضافة'}</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
