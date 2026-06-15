const router = require('express').Router();
const { pool } = require('../db');
const { auth, adminOnly } = require('../middleware/auth');

// تكاليف شهر معين
router.get('/', auth, adminOnly, async (req, res) => {
  const { month, year } = req.query;
  const now = new Date();
  const m = month || now.getMonth() + 1;
  const y = year || now.getFullYear();
  const result = await pool.query(
    'SELECT * FROM costs WHERE month=$1 AND year=$2 ORDER BY created_at',
    [m, y]
  );
  res.json(result.rows);
});

// إضافة تكلفة
router.post('/', auth, adminOnly, async (req, res) => {
  const { label, amount, month, year } = req.body;
  if (!label || !amount) return res.status(400).json({ error: 'label and amount required' });
  const now = new Date();
  const result = await pool.query(
    'INSERT INTO costs (label, amount, month, year, created_by) VALUES ($1,$2,$3,$4,$5) RETURNING *',
    [label, amount, month || now.getMonth() + 1, year || now.getFullYear(), req.user.id]
  );
  res.json(result.rows[0]);
});

// تعديل تكلفة
router.put('/:id', auth, adminOnly, async (req, res) => {
  const { label, amount } = req.body;
  const result = await pool.query(
    'UPDATE costs SET label=COALESCE($1,label), amount=COALESCE($2,amount) WHERE id=$3 RETURNING *',
    [label, amount, req.params.id]
  );
  res.json(result.rows[0]);
});

// حذف تكلفة
router.delete('/:id', auth, adminOnly, async (req, res) => {
  await pool.query('DELETE FROM costs WHERE id=$1', [req.params.id]);
  res.json({ ok: true });
});

// ملخص الربح لشهر معين
router.get('/profit', auth, adminOnly, async (req, res) => {
  const { month, year } = req.query;
  const now = new Date();
  const m = parseInt(month || now.getMonth() + 1);
  const y = parseInt(year || now.getFullYear());

  // إجمالي إيرادات العملاء في الشهر ده
  const revenueResult = await pool.query(`
    SELECT 
      COUNT(DISTINCT c.id) as client_count,
      SUM(CASE WHEN c.package_id IS NOT NULL THEN p.price ELSE c.custom_package_price END) as total_revenue
    FROM clients c
    LEFT JOIN packages p ON c.package_id = p.id
    WHERE EXTRACT(MONTH FROM c.package_start_date) = $1
      AND EXTRACT(YEAR FROM c.package_start_date) = $2
  `, [m, y]);

  // تكلفة الإعلانات الجوه الباكيدجات
  const adsCostResult = await pool.query(`
    SELECT 
      SUM(
        CASE 
          WHEN c.package_id IS NOT NULL THEN p.ad_days * p.ad_daily_rate
          WHEN c.custom_package_includes_ads THEN c.custom_package_ad_days * 161
          ELSE 0
        END
      ) as ads_cost
    FROM clients c
    LEFT JOIN packages p ON c.package_id = p.id
    WHERE EXTRACT(MONTH FROM c.package_start_date) = $1
      AND EXTRACT(YEAR FROM c.package_start_date) = $2
  `, [m, y]);

  // التكاليف التانية
  const costsResult = await pool.query(
    'SELECT SUM(amount) as total_costs FROM costs WHERE month=$1 AND year=$2',
    [m, y]
  );

  // إعلانات يدوية (مش جوه باكيدج)
  const manualAdsResult = await pool.query(`
    SELECT SUM(a.budget) as manual_ads_total
    FROM ads a
    JOIN clients c ON a.client_id = c.id
    WHERE a.source = 'manual'
      AND EXTRACT(MONTH FROM a.created_at) = $1
      AND EXTRACT(YEAR FROM a.created_at) = $2
  `, [m, y]);

  const revenue = parseFloat(revenueResult.rows[0].total_revenue || 0);
  const adsCost = parseFloat(adsCostResult.rows[0].ads_cost || 0);
  const otherCosts = parseFloat(costsResult.rows[0].total_costs || 0);
  const manualAds = parseFloat(manualAdsResult.rows[0].manual_ads_total || 0);
  const netProfit = revenue - adsCost - otherCosts - manualAds;

  res.json({
    month: m, year: y,
    client_count: parseInt(revenueResult.rows[0].client_count || 0),
    revenue,
    ads_cost: adsCost,
    manual_ads: manualAds,
    other_costs: otherCosts,
    net_profit: netProfit,
  });
});

module.exports = router;
