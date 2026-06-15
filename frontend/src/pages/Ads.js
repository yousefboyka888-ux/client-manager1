import { useState, useEffect } from 'react';
import api from '../api';

const STATUS = {
  running:  { label: 'شغال دلوقتي', badge: 'badge-green', dot: 'var(--green)' },
  upcoming: { label: 'لسه ماابتداش', badge: 'badge-amber', dot: 'var(--amber)' },
  ended:    { label: 'خلص', badge: 'badge-gray', dot: 'var(--text-3)' },
  no_date:  { label: 'محتاج تشغيل', badge: 'badge-amber', dot: 'var(--amber)' },
};

// تقسيم الإعلانات على حسب نوع الباكيدج
const SECTIONS = [
  { key: 'ads_only', label: '📢 إعلانات ممولة فقط', match: (a) => a.package_category === 'ads_only' },
  { key: 'large',    label: '⭐ باكيدجات كبيرة',     match: (a) => a.package_category === 'large_with_ads' },
  { key: 'small',    label: '📦 باكيدجات صغيرة',     match: (a) => a.package_category === 'small_with_ads' },
  { key: 'custom',   label: '✦ كاستم ويدوي',        match: (a) => !a.package_category || a.source === 'manual' },
];

export default function Ads() {
  const [ads, setAds] = useState([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState('all');
  const [startAd, setStartAd] = useState(null);
  const [startForm, setStartForm] = useState({ start_date: '', days: '' });

  const load = () => api.get('/ads/all').then(r => setAds(r.data)).catch(() => setAds([])).finally(() => setLoading(false));
  useEffect(() => { load(); }, []);

  const doStart = async () => {
    if (!startForm.start_date) return;
    await api.patch(`/ads/${startAd.id}/start`, { start_date: startForm.start_date, days: startForm.days || startAd.days });
    setStartAd(null); setStartForm({ start_date: '', days: '' }); load();
  };

  const doFinish = async (a) => {
    if (!window.confirm('تعلّم الإعلان ده إنه خلص؟')) return;
    await api.patch(`/ads/${a.id}/finish`);
    load();
  };

  const fmtDate = (d) => d ? new Date(d).toLocaleDateString('ar-EG', { day: 'numeric', month: 'short' }) : '—';

  const filtered = filter === 'all' ? ads : ads.filter(a => a.status === filter);
  const running = ads.filter(a => a.status === 'running').length;
  const needStart = ads.filter(a => a.status === 'no_date').length;
  const totalBudget = ads.reduce((s, a) => s + parseFloat(a.budget || 0), 0);
  const totalTax = ads.reduce((s, a) => s + parseFloat(a.budget) * parseFloat(a.tax_rate) / 100, 0);

  if (loading) return <div className="page"><div style={{ color: 'var(--text-2)', padding: 48 }}>جاري التحميل...</div></div>;

  const renderAd = (a) => {
    const st = STATUS[a.status] || STATUS.no_date;
    const tax = parseFloat(a.budget) * parseFloat(a.tax_rate) / 100;
    return (
      <div key={a.id} className="card" style={a.status === 'no_date' ? { borderColor: 'var(--amber)' } : {}}>
        <div style={{ display: 'flex', alignItems: 'flex-start', justifyContent: 'space-between', gap: 12 }}>
          <div style={{ flex: 1, minWidth: 0 }}>
            <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 4 }}>
              <span style={{ width: 8, height: 8, borderRadius: '50%', background: st.dot, boxShadow: a.status === 'running' ? `0 0 8px ${st.dot}` : 'none', flexShrink: 0 }} />
              <span style={{ fontWeight: 700, fontSize: 15 }}>{a.name}</span>
            </div>
            <div style={{ fontSize: 12.5, color: 'var(--text-2)' }}>{a.client_name}</div>
            {a.start_date ? (
              <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 6, display: 'flex', alignItems: 'center', gap: 6 }}>
                <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><rect x="3" y="4" width="18" height="18" rx="2"/><line x1="16" y1="2" x2="16" y2="6"/><line x1="8" y1="2" x2="8" y2="6"/><line x1="3" y1="10" x2="21" y2="10"/></svg>
                من {fmtDate(a.start_date)} لـ {fmtDate(a.end_date)} {a.days > 0 && `(${a.days} يوم)`}
              </div>
            ) : (
              <div style={{ fontSize: 12, color: 'var(--amber)', marginTop: 6 }}>⏳ لسه ماشتغلش — اضغط "تشغيل" لما يبدأ {a.days > 0 && `(${a.days} يوم)`}</div>
            )}
          </div>
          <div style={{ textAlign: 'left', flexShrink: 0 }}>
            <span className={`badge ${st.badge}`}>{st.label}</span>
            <div style={{ fontWeight: 800, marginTop: 8, fontFamily: 'var(--font-display)' }}>{parseFloat(a.budget).toLocaleString()} ج</div>
            <div style={{ fontSize: 11, color: 'var(--text-3)' }}>+ ضريبة {tax.toFixed(0)} ج</div>
          </div>
        </div>
        <div style={{ marginTop: 12, display: 'flex', gap: 8, justifyContent: 'flex-start', flexWrap: 'wrap' }}>
          {a.status === 'no_date' && (
            <button className="btn btn-primary btn-sm" onClick={() => { setStartAd(a); setStartForm({ start_date: new Date().toISOString().split('T')[0], days: a.days || '' }); }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polygon points="5 3 19 12 5 21 5 3"/></svg>
              تشغيل الإعلان
            </button>
          )}
          {(a.status === 'running' || a.status === 'ended') && (
            <button className="btn btn-sm" onClick={() => { setStartAd(a); setStartForm({ start_date: '', days: a.days || '' }); }}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="23 4 23 10 17 10"/><path d="M20.49 15a9 9 0 11-2.12-9.36L23 10"/></svg>
              تجديد
            </button>
          )}
          {a.status !== 'ended' && (
            <button className="btn btn-sm" onClick={() => doFinish(a)}>
              <svg width="13" height="13" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="20 6 9 17 4 12"/></svg>
              خلص
            </button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div className="page fade-in">
      <div className="page-header">
        <div>
          <div className="page-title">الإعلانات الممولة</div>
          <div className="page-sub">{running} شغال دلوقتي · {needStart} محتاج تشغيل · {ads.length} إجمالي</div>
        </div>
      </div>

      <div className="stats" style={{ marginBottom: 22 }}>
        <div className="stat"><div className="stat-val" style={{ color: 'var(--green)' }}>{running}</div><div className="stat-lbl">شغال دلوقتي</div></div>
        <div className="stat"><div className="stat-val" style={{ color: 'var(--amber)' }}>{needStart}</div><div className="stat-lbl">محتاج تشغيل</div></div>
        <div className="stat"><div className="stat-val" style={{ fontSize: 19, color: 'var(--accent-2)' }}>{totalBudget.toLocaleString()}</div><div className="stat-lbl">جنيه ميزانية</div></div>
        <div className="stat"><div className="stat-val" style={{ fontSize: 19, color: 'var(--red)' }}>{totalTax.toLocaleString(undefined,{maximumFractionDigits:0})}</div><div className="stat-lbl">جنيه ضريبة</div></div>
      </div>

      <div className="pill-tabs" style={{ marginBottom: 18 }}>
        {[['all','الكل'],['running','شغال'],['no_date','محتاج تشغيل'],['upcoming','قادم'],['ended','خلص']].map(([k,l]) => (
          <button key={k} className={`pill-tab ${filter === k ? 'active' : ''}`} onClick={() => setFilter(k)}>{l}</button>
        ))}
      </div>

      {filtered.length === 0 ? (
        <div className="empty">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="1.5"><polygon points="11 5 6 9 2 9 2 15 6 15 11 19 11 5"/><path d="M19.07 4.93a10 10 0 010 14.14"/><path d="M15.54 8.46a5 5 0 010 7.07"/></svg>
          <h3>مفيش إعلانات هنا</h3>
          <p>الإعلانات بتتولّد لما تضيف عميل بباكيدج فيها إعلان، أو تضيفها يدوي من صفحة العميل</p>
        </div>
      ) : SECTIONS.map(sec => {
        const secAds = filtered.filter(sec.match);
        if (secAds.length === 0) return null;
        return (
          <div key={sec.key} style={{ marginBottom: 24 }}>
            <div style={{ fontSize: 13, fontWeight: 700, color: 'var(--accent-2)', marginBottom: 10, fontFamily: 'var(--font-display)' }}>
              {sec.label} <span style={{ color: 'var(--text-3)', fontWeight: 400 }}>({secAds.length})</span>
            </div>
            {secAds.map(renderAd)}
          </div>
        );
      })}

      {/* مودال التشغيل/التجديد */}
      {startAd && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setStartAd(null)}>
          <div className="modal">
            <div className="modal-title">{startAd.status === 'no_date' ? 'تشغيل الإعلان' : 'تجديد الإعلان'}: {startAd.name}</div>
            <div className="grid2">
              <div className="form-group">
                <label className="form-label">تاريخ البداية *</label>
                <input className="input" type="date" value={startForm.start_date} onChange={e => setStartForm({...startForm, start_date: e.target.value})} autoFocus />
              </div>
              <div className="form-group">
                <label className="form-label">عدد الأيام *</label>
                <input className="input" type="number" value={startForm.days} onChange={e => setStartForm({...startForm, days: e.target.value})} placeholder="7" />
              </div>
            </div>
            {startForm.start_date && startForm.days && (
              <div className="tax-box" style={{ marginBottom: 4 }}>
                <div className="tax-line"><span>هيبدأ</span><span style={{ color: 'var(--green)' }}>{fmtDate(startForm.start_date)}</span></div>
                <div className="tax-line total"><span>هيخلص</span><span style={{ color: 'var(--accent-2)' }}>{fmtDate(new Date(new Date(startForm.start_date).getTime() + startForm.days * 86400000))}</span></div>
              </div>
            )}
            <div className="modal-footer">
              <button className="btn" onClick={() => setStartAd(null)}>إلغاء</button>
              <button className="btn btn-primary" onClick={doStart}>تأكيد</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
