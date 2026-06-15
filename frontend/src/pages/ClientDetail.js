import { useState, useEffect } from 'react';
import { useParams, useNavigate } from 'react-router-dom';
import api from '../api';

const TASK_TYPES = ['ديزاين', 'فيديو', 'إعلان ممول', 'كونتنت', 'أخرى'];

export default function ClientDetail() {
  const { id } = useParams();
  const navigate = useNavigate();
  const [client, setClient] = useState(null);
  const [tab, setTab] = useState('checkpoints');
  const [modal, setModal] = useState(null);
  const [taskForm, setTaskForm] = useState({ name: '', type: 'ديزاين' });
  const [adForm, setAdForm] = useState({ name: '', budget: '', tax_rate: 14, start_date: '', days: '' });
  const [cpForm, setCpForm] = useState({ title: '', description: '' });
  const [loading, setLoading] = useState(true);

  const load = () => api.get(`/clients/${id}`).then(r => setClient(r.data)).finally(() => setLoading(false));
  useEffect(() => { load(); }, [id]);

  const addTask = async () => {
    if (!taskForm.name.trim()) return;
    await api.post('/tasks', { client_id: id, ...taskForm });
    setTaskForm({ name: '', type: 'ديزاين' }); setModal(null); load();
  };
  const toggleTask = async taskId => { await api.patch(`/tasks/${taskId}/toggle`); load(); };
  const setTaskDate = async (taskId, date) => { await api.patch(`/tasks/${taskId}/date`, { due_date: date }); load(); };
  const delTask = async taskId => { if (!window.confirm('تمسح التاسك؟')) return; await api.delete(`/tasks/${taskId}`); load(); };

  const addCheckpoint = async () => {
    if (!cpForm.title.trim()) return;
    await api.post('/checkpoints', { client_id: id, ...cpForm });
    setCpForm({ title: '', description: '' }); setModal(null); load();
  };
  const toggleCp = async cpId => { await api.patch(`/checkpoints/${cpId}/toggle`); load(); };
  const delCp = async cpId => { if (!window.confirm('تمسح الـ checkpoint؟')) return; await api.delete(`/checkpoints/${cpId}`); load(); };

  const addAd = async () => {
    if (!adForm.name.trim() || !adForm.budget) return;
    await api.post('/ads', { client_id: id, ...adForm, source: 'manual' });
    setAdForm({ name: '', budget: '', tax_rate: 14, start_date: '', days: '' }); setModal(null); load();
  };
  const delAd = async adId => { if (!window.confirm('تمسح الإعلان؟')) return; await api.delete(`/ads/${adId}`); load(); };

  if (loading) return <div className="page"><div style={{ color: 'var(--text-2)', padding: 48 }}>جاري التحميل...</div></div>;
  if (!client) return <div className="page">العميل مش موجود</div>;

  const tasks = client.tasks || [];
  const checkpoints = client.checkpoints || [];
  const ads = client.ads || [];
  const taskTotal = tasks.length, taskDone = tasks.filter(t => t.done).length;
  const cpTotal = checkpoints.length, cpDone = checkpoints.filter(c => c.done).length;
  const pct = taskTotal ? Math.round(taskDone / taskTotal * 100) : 0;
  const cpPct = cpTotal ? Math.round(cpDone / cpTotal * 100) : 0;
  const totalBudget = ads.reduce((s, a) => s + parseFloat(a.budget), 0);
  const totalTax = ads.reduce((s, a) => s + parseFloat(a.budget) * parseFloat(a.tax_rate) / 100, 0);

  const pkgName = client.package_id ? client.package_name : client.custom_package_name;
  const pkgPrice = client.package_id ? parseFloat(client.package_price || 0) : parseFloat(client.custom_package_price || 0);
  const pkgDetails = (() => {
    if (client.package_id) {
      try { return Array.isArray(client.package_details) ? client.package_details : JSON.parse(client.package_details || '[]'); } catch { return []; }
    }
    return client.custom_package_details ? [client.custom_package_details] : [];
  })();

  const TABS = [
    ['checkpoints', `Checkpoints (${cpTotal})`],
    ['tasks', `التاسكات (${taskTotal})`],
    ['ads', `الإعلانات (${ads.length})`],
  ];

  return (
    <div className="page fade-in">
      <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 16 }}>
        <button className="btn btn-ghost btn-icon btn-sm" onClick={() => navigate('/clients')}>
          <svg width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="15 18 9 12 15 6"/></svg>
        </button>
        <div style={{ flex: 1 }}>
          <div className="page-title">{client.name}</div>
          {client.plan && <div className="page-sub">{client.plan}</div>}
        </div>
      </div>

      {/* Package info */}
      {pkgName && (
        <div className="card" style={{ marginBottom: 16, borderColor: 'rgba(99,102,241,0.3)' }}>
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'flex-start', gap: 10 }}>
            <div style={{ flex: 1 }}>
              <div style={{ fontWeight: 600, marginBottom: 6 }}>{pkgName}</div>
              {pkgDetails.length > 0 && (
                <div style={{ display: 'flex', flexWrap: 'wrap', gap: 5 }}>
                  {pkgDetails.map((d, i) => <span key={i} className="badge badge-gray" style={{ fontSize: 11 }}>{d}</span>)}
                </div>
              )}
              {client.package_start_date && (
                <div style={{ fontSize: 11, color: 'var(--text-3)', marginTop: 6 }}>
                  {new Date(client.package_start_date).toLocaleDateString('ar-EG')} → {new Date(client.package_end_date).toLocaleDateString('ar-EG')}
                </div>
              )}
            </div>
            <div style={{ textAlign: 'left', flexShrink: 0 }}>
              <div style={{ fontWeight: 700, color: 'var(--green)', fontSize: 16 }}>{pkgPrice.toLocaleString()} جنيه</div>
              {(client.package_includes_ads || client.custom_package_includes_ads) && (
                <div style={{ fontSize: 11, color: 'var(--amber)', marginTop: 2 }}>
                  شامل {client.package_ad_days || client.custom_package_ad_days} يوم إعلان
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Stats */}
      <div className="stats" style={{ marginBottom: 16 }}>
        <div className="stat">
          <div className="stat-val" style={{ color: 'var(--accent-2)' }}>{cpPct}%</div>
          <div className="stat-lbl">Checkpoints</div>
        </div>
        <div className="stat">
          <div className="stat-val" style={{ color: pct === 100 ? 'var(--green)' : 'var(--text)' }}>{pct}%</div>
          <div className="stat-lbl">تاسكات</div>
        </div>
        <div className="stat">
          <div className="stat-val">{taskTotal}</div>
          <div className="stat-lbl">إجمالي تاسكات</div>
        </div>
        <div className="stat">
          <div className="stat-val" style={{ color: 'var(--green)' }}>{taskDone}</div>
          <div className="stat-lbl">خلصوا</div>
        </div>
      </div>
      <div className="progress" style={{ marginBottom: 20 }}>
        <div className="progress-fill green" style={{ width: `${cpPct}%` }} />
      </div>

      {/* Tabs */}
      <div style={{ display: 'flex', gap: 4, background: 'var(--surface-2)', borderRadius: 8, padding: 3, marginBottom: 16, overflowX: 'auto' }}>
        {TABS.map(([key, label]) => (
          <button key={key} onClick={() => setTab(key)}
            style={{ padding: '7px 14px', borderRadius: 6, border: 'none', cursor: 'pointer', fontFamily: 'inherit', fontSize: 13, fontWeight: 500, whiteSpace: 'nowrap', transition: 'all 0.15s',
              background: tab === key ? 'var(--surface)' : 'transparent',
              color: tab === key ? 'var(--text)' : 'var(--text-2)',
              boxShadow: tab === key ? '0 0 0 0.5px var(--border)' : 'none'
            }}>{label}</button>
        ))}
      </div>

      {/* CHECKPOINTS TAB */}
      {tab === 'checkpoints' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ fontWeight: 600 }}>Checkpoints الشهرية</div>
            <button className="btn btn-primary btn-sm" onClick={() => setModal('cp')}>+ إضافة</button>
          </div>
          {checkpoints.length === 0 ? (
            <div className="empty" style={{ padding: 32 }}><p style={{ color: 'var(--text-3)' }}>مفيش checkpoints لسه — ابدأ بإضافة أول واحد</p></div>
          ) : checkpoints.map(cp => (
            <div key={cp.id} className="task-row">
              <div className={`checkbox ${cp.done ? 'checked' : ''}`} onClick={() => toggleCp(cp.id)}>
                {cp.done && <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
              </div>
              <div style={{ flex: 1 }}>
                <div style={{ fontWeight: 500, textDecoration: cp.done ? 'line-through' : 'none', color: cp.done ? 'var(--text-3)' : 'var(--text)' }}>{cp.title}</div>
                {cp.description && <div style={{ fontSize: 12, color: 'var(--text-3)', marginTop: 2 }}>{cp.description}</div>}
                {cp.done && cp.done_by_name && <div style={{ fontSize: 11, color: 'var(--green)', marginTop: 2 }}>✓ {cp.done_by_name} · {new Date(cp.done_at).toLocaleDateString('ar-EG')}</div>}
              </div>
              {cp.done ? <span className="badge badge-green">خلص</span> : <span className="badge badge-amber">جاري</span>}
              <button className="btn btn-danger btn-icon btn-sm" onClick={() => delCp(cp.id)}>
                <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
              </button>
            </div>
          ))}
        </div>
      )}

      {/* TASKS TAB */}
      {tab === 'tasks' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ fontWeight: 600 }}>التاسكات</div>
            <button className="btn btn-primary btn-sm" onClick={() => setModal('task')}>+ إضافة</button>
          </div>
          {tasks.length === 0 ? (
            <div className="empty" style={{ padding: 32 }}><p style={{ color: 'var(--text-3)' }}>مفيش تاسكات لسه</p></div>
          ) : (() => {
            const groups = {};
            tasks.forEach(t => { (groups[t.type] = groups[t.type] || []).push(t); });
            return Object.entries(groups).map(([type, items]) => {
              const doneCount = items.filter(x => x.done).length;
              return (
                <div key={type} style={{ marginBottom: 18 }}>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8, marginBottom: 6, paddingBottom: 6, borderBottom: '2px solid var(--border)' }}>
                    <span style={{ fontWeight: 700, fontSize: 14, color: 'var(--accent-2)' }}>{type}</span>
                    <span className="badge badge-gray" style={{ fontSize: 10 }}>{doneCount}/{items.length}</span>
                  </div>
                  {items.map(t => (
                    <div key={t.id} className="task-row">
                      <div className={`checkbox ${t.done ? 'checked' : ''}`} onClick={() => toggleTask(t.id)}>
                        {t.done && <svg width="11" height="11" viewBox="0 0 24 24" fill="none" stroke="white" strokeWidth="3"><polyline points="20 6 9 17 4 12"/></svg>}
                      </div>
                      <div style={{ flex: 1 }}>
                        <div style={{ fontWeight: 500, fontSize: 14, textDecoration: t.done ? 'line-through' : 'none', color: t.done ? 'var(--text-3)' : 'var(--text)' }}>{t.name}</div>
                        <div style={{ display: 'flex', gap: 6, marginTop: 4, alignItems: 'center', flexWrap: 'wrap' }}>
                          <input
                            type="date"
                            value={t.due_date ? t.due_date.split('T')[0] : ''}
                            onChange={e => setTaskDate(t.id, e.target.value)}
                            style={{ width: 'auto', padding: '2px 8px', fontSize: 11, background: 'var(--surface-2)', border: '1px solid var(--border)', borderRadius: 6, color: 'var(--text-2)', fontFamily: 'inherit' }}
                          />
                          {t.done && t.done_by_name && <span style={{ fontSize: 11, color: 'var(--green)' }}>✓ {t.done_by_name}</span>}
                        </div>
                      </div>
                      {t.done ? <span className="badge badge-green">خلص</span> : <span className="badge badge-amber">جاري</span>}
                      <button className="btn btn-danger btn-icon btn-sm" onClick={() => delTask(t.id)}>
                        <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
                      </button>
                    </div>
                  ))}
                </div>
              );
            });
          })()}
        </div>
      )}

      {/* ADS TAB */}
      {tab === 'ads' && (
        <div className="card">
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: 12 }}>
            <div style={{ fontWeight: 600 }}>الإعلانات الممولة (يدوي)</div>
            <button className="btn btn-primary btn-sm" onClick={() => setModal('ad')}>+ إضافة</button>
          </div>
          {ads.length === 0 ? (
            <div className="empty" style={{ padding: 32 }}><p style={{ color: 'var(--text-3)' }}>مفيش إعلانات يدوية</p></div>
          ) : (
            <>
              {ads.map(a => {
                const tax = parseFloat(a.budget) * parseFloat(a.tax_rate) / 100;
                return (
                  <div key={a.id} style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', padding: '10px 0', borderBottom: '1px solid var(--border)', gap: 10 }}>
                    <div><div style={{ fontWeight: 500 }}>{a.name}</div><div style={{ fontSize: 11, color: 'var(--text-3)' }}>ضريبة {a.tax_rate}% = {tax.toFixed(2)} جنيه</div></div>
                    <div style={{ textAlign: 'left' }}>
                      <div style={{ fontWeight: 600 }}>{parseFloat(a.budget).toFixed(2)} جنيه</div>
                    </div>
                    <button className="btn btn-danger btn-icon btn-sm" onClick={() => delAd(a.id)}>
                      <svg width="12" height="12" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2"><polyline points="3 6 5 6 21 6"/><path d="M19 6l-1 14H6L5 6"/></svg>
                    </button>
                  </div>
                );
              })}
              <div className="tax-box">
                <div className="tax-line"><span>المجموع</span><span>{totalBudget.toFixed(2)} جنيه</span></div>
                <div className="tax-line"><span>الضريبة 14%</span><span style={{ color: 'var(--red)' }}>{totalTax.toFixed(2)} جنيه</span></div>
                <div className="tax-line total"><span>الإجمالي</span><span style={{ color: 'var(--indigo)' }}>{(totalBudget + totalTax).toFixed(2)} جنيه</span></div>
              </div>
            </>
          )}
        </div>
      )}

      {/* CHECKPOINT MODAL */}
      {modal === 'cp' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-title">Checkpoint جديد</div>
            <div className="form-group">
              <label className="form-label">العنوان *</label>
              <input className="input" value={cpForm.title} onChange={e => setCpForm({...cpForm, title: e.target.value})} placeholder="مثلاً: تسليم التصاميم الأسبوع الأول" autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label">تفاصيل (اختياري)</label>
              <textarea className="textarea" value={cpForm.description} onChange={e => setCpForm({...cpForm, description: e.target.value})} placeholder="أي تفاصيل إضافية..." style={{ minHeight: 60 }} />
            </div>
            <div className="modal-footer">
              <button className="btn" onClick={() => setModal(null)}>إلغاء</button>
              <button className="btn btn-primary" onClick={addCheckpoint}>إضافة</button>
            </div>
          </div>
        </div>
      )}

      {/* TASK MODAL */}
      {modal === 'task' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-title">تاسك جديد</div>
            <div className="form-group">
              <label className="form-label">اسم التاسك *</label>
              <input className="input" value={taskForm.name} onChange={e => setTaskForm({...taskForm, name: e.target.value})} placeholder="مثلاً: تصميم 4 بوستات أسبوع 1" autoFocus />
            </div>
            <div className="form-group">
              <label className="form-label">النوع</label>
              <select className="select" value={taskForm.type} onChange={e => setTaskForm({...taskForm, type: e.target.value})}>
                {TASK_TYPES.map(t => <option key={t}>{t}</option>)}
              </select>
            </div>
            <div className="modal-footer">
              <button className="btn" onClick={() => setModal(null)}>إلغاء</button>
              <button className="btn btn-primary" onClick={addTask}>إضافة</button>
            </div>
          </div>
        </div>
      )}

      {/* AD MODAL */}
      {modal === 'ad' && (
        <div className="modal-overlay" onClick={e => e.target === e.currentTarget && setModal(null)}>
          <div className="modal">
            <div className="modal-title">إعلان يدوي جديد</div>
            <div className="form-group">
              <label className="form-label">اسم الإعلان *</label>
              <input className="input" value={adForm.name} onChange={e => setAdForm({...adForm, name: e.target.value})} placeholder="مثلاً: كمبين رمضان" autoFocus />
            </div>
            <div className="grid2">
              <div className="form-group">
                <label className="form-label">الميزانية (جنيه) *</label>
                <input className="input" type="number" value={adForm.budget} onChange={e => setAdForm({...adForm, budget: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">الضريبة %</label>
                <input className="input" type="number" value={adForm.tax_rate} onChange={e => setAdForm({...adForm, tax_rate: e.target.value})} />
              </div>
            </div>
            <div className="grid2">
              <div className="form-group">
                <label className="form-label">تاريخ البداية</label>
                <input className="input" type="date" value={adForm.start_date} onChange={e => setAdForm({...adForm, start_date: e.target.value})} />
              </div>
              <div className="form-group">
                <label className="form-label">عدد الأيام</label>
                <input className="input" type="number" value={adForm.days} onChange={e => setAdForm({...adForm, days: e.target.value})} placeholder="مثلاً: 7" />
              </div>
            </div>
            {adForm.budget > 0 && (
              <div className="tax-box" style={{ marginBottom: 4 }}>
                <div className="tax-line"><span>الضريبة</span><span style={{ color: 'var(--red)' }}>{(adForm.budget * adForm.tax_rate / 100).toFixed(2)} جنيه</span></div>
                <div className="tax-line total"><span>الإجمالي</span><span style={{ color: 'var(--accent-2)' }}>{(parseFloat(adForm.budget) * (1 + adForm.tax_rate / 100)).toFixed(2)} جنيه</span></div>
              </div>
            )}
            <div className="modal-footer">
              <button className="btn" onClick={() => setModal(null)}>إلغاء</button>
              <button className="btn btn-primary" onClick={addAd}>إضافة</button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
