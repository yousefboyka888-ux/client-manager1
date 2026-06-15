const router = require('express').Router();
const { pool } = require('../db');
const { auth } = require('../middleware/auth');

// كل العملاء مع إحصائياتهم
router.get('/', auth, async (req, res) => {
  const result = await pool.query(`
    SELECT 
      c.*,
      u.username as created_by_name,
      p.name as package_name,
      p.category as package_category,
      p.price as package_price,
      p.includes_ads as package_includes_ads,
      p.ad_days as package_ad_days,
      p.ad_daily_rate as package_ad_daily_rate,
      COUNT(DISTINCT t.id) as task_count,
      COUNT(DISTINCT CASE WHEN t.done = true THEN t.id END) as done_count,
      COUNT(DISTINCT cp.id) as checkpoint_count,
      COUNT(DISTINCT CASE WHEN cp.done = true THEN cp.id END) as checkpoint_done,
      COUNT(DISTINCT a.id) as ads_count,
      COALESCE(SUM(a.budget), 0) as total_budget
    FROM clients c
    LEFT JOIN users u ON c.created_by = u.id
    LEFT JOIN packages p ON c.package_id = p.id
    LEFT JOIN tasks t ON t.client_id = c.id
    LEFT JOIN checkpoints cp ON cp.client_id = c.id
    LEFT JOIN ads a ON a.client_id = c.id
    GROUP BY c.id, u.username, p.name, p.category, p.price, p.includes_ads, p.ad_days, p.ad_daily_rate
    ORDER BY c.created_at DESC
  `);
  res.json(result.rows);
});

// عميل واحد بالتفاصيل
router.get('/:id', auth, async (req, res) => {
  const client = await pool.query(
    `SELECT c.*, p.name as package_name, p.category as package_category, p.price as package_price,
            p.includes_ads as package_includes_ads, p.ad_days as package_ad_days,
            p.ad_daily_rate as package_ad_daily_rate, p.details as package_details,
            p.original_price as package_original_price
     FROM clients c LEFT JOIN packages p ON c.package_id = p.id WHERE c.id = $1`,
    [req.params.id]
  );
  if (!client.rows[0]) return res.status(404).json({ error: 'Not found' });
  const tasks = await pool.query(
    'SELECT t.*, u.username as done_by_name FROM tasks t LEFT JOIN users u ON t.done_by = u.id WHERE t.client_id = $1 ORDER BY t.created_at',
    [req.params.id]
  );
  const checkpoints = await pool.query(
    `SELECT cp.*, u.username as done_by_name FROM checkpoints cp
     LEFT JOIN users u ON cp.done_by = u.id WHERE cp.client_id = $1 ORDER BY cp.created_at`,
    [req.params.id]
  );
  const ads = await pool.query('SELECT * FROM ads WHERE client_id = $1 ORDER BY created_at', [req.params.id]);
  res.json({ ...client.rows[0], tasks: tasks.rows, checkpoints: checkpoints.rows, ads: ads.rows });
});

// إضافة عميل
// يحوّل محتوى الباكيدج لتاسكات تلقائياً
async function generateTasksFromPackage(clientId, userId, detailsArray) {
  if (!Array.isArray(detailsArray)) return;
  for (const item of detailsArray) {
    const text = String(item).trim();
    if (!text) continue;
    // نحاول نطلع رقم من أول النص (مثلاً "10 تصميم احترافي")
    const match = text.match(/^(\d+)\s+(.*)$/);
    let count = 1, label = text, type = 'أخرى';

    if (match) {
      count = parseInt(match[1]);
      label = match[2];
    }

    // نحدد نوع التاسك من الكلمات
    const lower = text.toLowerCase();
    let isAd = false;
    if (/تصميم|ديزاين|بوست|design/i.test(text)) type = 'ديزاين';
    else if (/فيديو|ريلز|reels|مونتاج|شورت|video/i.test(text)) type = 'فيديو';
    else if (/ستوري|ستوريز|story/i.test(text)) type = 'كونتنت';
    else if (/كتابة|محتوى|محتوي|كابشن/i.test(text)) type = 'كونتنت';
    else if (/إعلان|اعلان|ممول|ad/i.test(text)) { type = 'إعلان ممول'; isAd = true; }
    else if (/خطة|تحليل|بلان|plan/i.test(text)) type = 'أخرى';

    // الإعلانات والخطط = تاسك واحد دايماً (حتى لو فيها رقم أيام)
    // باقي البنود اللي فيها عدد = تاسك لكل وحدة
    if (!isAd && type !== 'أخرى' && count > 1 && count <= 50) {
      for (let i = 1; i <= count; i++) {
        await pool.query(
          'INSERT INTO tasks (client_id, name, type, created_by) VALUES ($1,$2,$3,$4)',
          [clientId, `${label} (${i})`, type, userId]
        );
      }
    } else {
      await pool.query(
        'INSERT INTO tasks (client_id, name, type, created_by) VALUES ($1,$2,$3,$4)',
        [clientId, text, type, userId]
      );
    }
  }
}

router.post('/', auth, async (req, res) => {
  try {
    const { name, plan, package_id, package_start_date,
      custom_package_name, custom_package_price, custom_package_includes_ads,
      custom_package_ad_days, custom_package_ad_budget, custom_package_details } = req.body;
    if (!name) return res.status(400).json({ error: 'Name required' });

    const startDate = package_start_date || new Date().toISOString().split('T')[0];
    const result = await pool.query(
      `INSERT INTO clients (name, plan, package_id, package_start_date, package_end_date,
        custom_package_name, custom_package_price, custom_package_includes_ads,
        custom_package_ad_days, custom_package_ad_budget, custom_package_details, created_by)
       VALUES ($1,$2,$3,$4, $4::date + INTERVAL '30 days',$5,$6,$7,$8,$9,$10,$11) RETURNING *`,
      [name, plan || null, package_id || null, startDate,
       custom_package_name || null, custom_package_price || null,
       custom_package_includes_ads || false, custom_package_ad_days || 0,
       custom_package_ad_budget || 0, custom_package_details || null, req.user.id]
    );
    const client = result.rows[0];

    // نولّد التاسكات تلقائياً من محتوى الباكيدج
    if (package_id) {
      const pkg = await pool.query('SELECT * FROM packages WHERE id = $1', [package_id]);
      if (pkg.rows[0]) {
        let details = pkg.rows[0].details;
        if (typeof details === 'string') { try { details = JSON.parse(details); } catch { details = []; } }
        await generateTasksFromPackage(client.id, req.user.id, details);

        // لو الباكيدج فيها إعلانات، نعمل إعلان في صفحة الإعلانات (بدون تاريخ — الأدمن يحدده)
        if (pkg.rows[0].includes_ads && pkg.rows[0].ad_days > 0) {
          await pool.query(
            `INSERT INTO ads (client_id, name, budget, tax_rate, days, daily_rate, source, created_by)
             VALUES ($1,$2,$3,$4,$5,$6,'package',$7)`,
            [client.id, `إعلان باكيدج ${pkg.rows[0].name}`,
             parseFloat(pkg.rows[0].ad_daily_rate) * parseInt(pkg.rows[0].ad_days),
             14, pkg.rows[0].ad_days, pkg.rows[0].ad_daily_rate, req.user.id]
          );
        }
      }
    } else if (custom_package_details) {
      const lines = String(custom_package_details).split(/[\n,؛;]+/).map(s => s.trim()).filter(Boolean);
      await generateTasksFromPackage(client.id, req.user.id, lines);
      // كستوم فيه إعلان
      if (custom_package_includes_ads && custom_package_ad_days > 0) {
        await pool.query(
          `INSERT INTO ads (client_id, name, budget, tax_rate, days, daily_rate, source, created_by)
           VALUES ($1,$2,$3,$4,$5,$6,'package',$7)`,
          [client.id, `إعلان ${custom_package_name || 'Custom Package'}`,
           custom_package_ad_budget || 0, 14, custom_package_ad_days, 161, req.user.id]
        );
      }
    }

    res.json(client);
  } catch (e) {
    console.error('Create client error:', e.message);
    res.status(500).json({ error: e.message });
  }
});

// تعديل عميل
router.put('/:id', auth, async (req, res) => {
  const { name, plan, package_id, package_start_date,
    custom_package_name, custom_package_price, custom_package_includes_ads,
    custom_package_ad_days, custom_package_ad_budget, custom_package_details } = req.body;
  const result = await pool.query(
    `UPDATE clients SET
      name = COALESCE($1, name), plan = COALESCE($2, plan),
      package_id = $3, package_start_date = COALESCE($4, package_start_date),
      package_end_date = CASE WHEN $4 IS NOT NULL THEN $4::date + INTERVAL '30 days' ELSE package_end_date END,
      custom_package_name = $5, custom_package_price = $6,
      custom_package_includes_ads = COALESCE($7, custom_package_includes_ads),
      custom_package_ad_days = COALESCE($8, custom_package_ad_days),
      custom_package_ad_budget = COALESCE($9, custom_package_ad_budget),
      custom_package_details = $10
    WHERE id = $11 RETURNING *`,
    [name, plan, package_id, package_start_date,
     custom_package_name, custom_package_price, custom_package_includes_ads,
     custom_package_ad_days, custom_package_ad_budget, custom_package_details, req.params.id]
  );
  res.json(result.rows[0]);
});

// حذف عميل
router.delete('/:id', auth, async (req, res) => {
  await pool.query('DELETE FROM clients WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

module.exports = router;

