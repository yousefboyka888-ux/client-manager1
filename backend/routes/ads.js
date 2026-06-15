const router = require('express').Router();
const { pool } = require('../db');
const { auth } = require('../middleware/auth');

// إضافة إعلان
router.post('/', auth, async (req, res) => {
  const { client_id, name, budget, tax_rate = 14, days = 0, start_date } = req.body;
  if (!client_id || !name || !budget) return res.status(400).json({ error: 'client_id, name, budget required' });
  const start = start_date || null;
  const result = await pool.query(
    `INSERT INTO ads (client_id, name, budget, tax_rate, days, start_date, end_date, created_by)
     VALUES ($1,$2,$3,$4,$5,$6, CASE WHEN $6::date IS NOT NULL AND $5 > 0 THEN $6::date + ($5 || ' days')::interval ELSE NULL END, $7)
     RETURNING *`,
    [client_id, name, budget, tax_rate, days || 0, start, req.user.id]
  );
  res.json(result.rows[0]);
});

// تشغيل الإعلان (تشيك بوينت): يحدد تاريخ البداية والنهاية تتحسب من المدة
router.patch('/:id/start', auth, async (req, res) => {
  const { start_date, days } = req.body;
  if (!start_date) return res.status(400).json({ error: 'لازم تاريخ البداية' });
  const result = await pool.query(
    `UPDATE ads SET start_date = $1, days = COALESCE($2, days),
       end_date = $1::date + (COALESCE($2, days) || ' days')::interval
     WHERE id = $3 RETURNING *`,
    [start_date, days || null, req.params.id]
  );
  res.json(result.rows[0]);
});

// تعليم الإعلان إنه خلص يدوياً
router.patch('/:id/finish', auth, async (req, res) => {
  const result = await pool.query(
    `UPDATE ads SET
       start_date = COALESCE(start_date, CURRENT_DATE - (COALESCE(days,1) || ' days')::interval),
       end_date = CURRENT_DATE - INTERVAL '1 day'
     WHERE id = $1 RETURNING *`,
    [req.params.id]
  );
  res.json(result.rows[0]);
});

// تجديد إعلان (تاريخ جديد + أيام جديدة)
router.patch('/:id/renew', auth, async (req, res) => {
  const { start_date, days } = req.body;
  if (!start_date || !days) return res.status(400).json({ error: 'لازم تاريخ وعدد أيام' });
  const result = await pool.query(
    `UPDATE ads SET start_date = $1, days = $2,
       end_date = $1::date + ($2 || ' days')::interval
     WHERE id = $3 RETURNING *`,
    [start_date, days, req.params.id]
  );
  res.json(result.rows[0]);
});

// تعديل إعلان
router.put('/:id', auth, async (req, res) => {
  const { name, budget, tax_rate } = req.body;
  const result = await pool.query(
    'UPDATE ads SET name = COALESCE($1, name), budget = COALESCE($2, budget), tax_rate = COALESCE($3, tax_rate) WHERE id = $4 RETURNING *',
    [name, budget, tax_rate, req.params.id]
  );
  res.json(result.rows[0]);
});

// حذف إعلان
router.delete('/:id', auth, async (req, res) => {
  await pool.query('DELETE FROM ads WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

// كل الإعلانات مع حالتها (شغالة / خلصت / لسه)
router.get('/all', auth, async (req, res) => {
  const result = await pool.query(`
    SELECT a.*, c.name as client_name,
      p.category as package_category,
      CASE
        WHEN a.start_date IS NULL THEN 'no_date'
        WHEN CURRENT_DATE < a.start_date THEN 'upcoming'
        WHEN a.end_date IS NOT NULL AND CURRENT_DATE > a.end_date THEN 'ended'
        ELSE 'running'
      END as status
    FROM ads a
    JOIN clients c ON a.client_id = c.id
    LEFT JOIN packages p ON c.package_id = p.id
    ORDER BY a.start_date DESC NULLS LAST, a.created_at DESC
  `);
  res.json(result.rows);
});

// إجمالي كل الإعلانات (dashboard)
router.get('/summary', auth, async (req, res) => {
  const result = await pool.query(`
    SELECT 
      c.name as client_name,
      c.id as client_id,
      COUNT(a.id) as ads_count,
      SUM(a.budget) as total_budget,
      SUM(a.budget * a.tax_rate / 100) as total_tax,
      SUM(a.budget + a.budget * a.tax_rate / 100) as total_with_tax
    FROM ads a
    JOIN clients c ON a.client_id = c.id
    GROUP BY c.id, c.name
    ORDER BY total_with_tax DESC
  `);
  res.json(result.rows);
});

module.exports = router;
