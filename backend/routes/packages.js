const router = require('express').Router();
const { pool } = require('../db');
const { auth, adminOnly } = require('../middleware/auth');

// كل الباكيدجات
router.get('/', auth, async (req, res) => {
  const result = await pool.query('SELECT * FROM packages WHERE active = true ORDER BY category, price');
  res.json(result.rows);
});

// إضافة باكيدج (admin)
router.post('/', auth, adminOnly, async (req, res) => {
  const { name, category, price, original_price, includes_ads, ad_days, ad_daily_rate, details } = req.body;
  if (!name || !category || !price) return res.status(400).json({ error: 'name, category, price required' });
  const result = await pool.query(
    'INSERT INTO packages (name, category, price, original_price, includes_ads, ad_days, ad_daily_rate, details) VALUES ($1,$2,$3,$4,$5,$6,$7,$8) RETURNING *',
    [name, category, price, original_price || null, includes_ads || false, ad_days || 0, ad_daily_rate || 0, JSON.stringify(details || [])]
  );
  res.json(result.rows[0]);
});

// تعديل باكيدج (admin)
router.put('/:id', auth, adminOnly, async (req, res) => {
  const { name, category, price, original_price, includes_ads, ad_days, ad_daily_rate, details, active } = req.body;
  const result = await pool.query(
    `UPDATE packages SET
      name = COALESCE($1, name),
      category = COALESCE($2, category),
      price = COALESCE($3, price),
      original_price = COALESCE($4, original_price),
      includes_ads = COALESCE($5, includes_ads),
      ad_days = COALESCE($6, ad_days),
      ad_daily_rate = COALESCE($7, ad_daily_rate),
      details = COALESCE($8, details),
      active = COALESCE($9, active)
    WHERE id = $10 RETURNING *`,
    [name, category, price, original_price, includes_ads, ad_days, ad_daily_rate, details ? JSON.stringify(details) : null, active, req.params.id]
  );
  res.json(result.rows[0]);
});

// حذف باكيدج (soft delete)
router.delete('/:id', auth, adminOnly, async (req, res) => {
  await pool.query('UPDATE packages SET active = false WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

module.exports = router;
