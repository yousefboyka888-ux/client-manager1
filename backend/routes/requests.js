const router = require('express').Router();
const { pool } = require('../db');
const { auth } = require('../middleware/auth');

async function notify(userId, message, type = 'info', link = null) {
  await pool.query(
    'INSERT INTO notifications (user_id, message, type, link) VALUES ($1,$2,$3,$4)',
    [userId, message, type, link]
  );
}

// كل الطلبات اللي ليها علاقة باليوزر (مرسلة أو مستقبلة)
router.get('/', auth, async (req, res) => {
  const result = await pool.query(`
    SELECT r.*,
      fu.username as from_name,
      tu.username as to_name
    FROM requests r
    JOIN users fu ON r.from_user = fu.id
    JOIN users tu ON r.to_user = tu.id
    WHERE r.from_user = $1 OR r.to_user = $1
    ORDER BY r.created_at DESC
  `, [req.user.id]);
  res.json(result.rows);
});

// هل اليوزر مقفول عليه؟ (عنده طلب فات عليه أقل من ساعتين على التسليم ولسه ماسلّمش)
router.get('/lock-status', auth, async (req, res) => {
  const result = await pool.query(`
    SELECT * FROM requests
    WHERE to_user = $1 AND status = 'pending'
      AND due_at - INTERVAL '2 hours' <= NOW()
    ORDER BY due_at ASC
    LIMIT 1
  `, [req.user.id]);
  res.json({ locked: !!result.rows[0], request: result.rows[0] || null });
});

// إنشاء طلب
router.post('/', auth, async (req, res) => {
  const { to_user, type, title, description, due_at } = req.body;
  if (!to_user || !type || !title || !due_at) return res.status(400).json({ error: 'كل الحقول مطلوبة' });
  const result = await pool.query(
    `INSERT INTO requests (from_user, to_user, type, title, description, due_at)
     VALUES ($1,$2,$3,$4,$5,$6) RETURNING *`,
    [req.user.id, to_user, type, title, description || null, due_at]
  );
  // إشعار للمستقبل
  await notify(to_user, `طلب جديد من ${req.user.username}: ${title}`, 'request', '/requests');
  res.json(result.rows[0]);
});

// تسليم الطلب
router.patch('/:id/deliver', auth, async (req, res) => {
  const { delivery_note } = req.body;
  const reqRow = await pool.query('SELECT * FROM requests WHERE id = $1', [req.params.id]);
  if (!reqRow.rows[0]) return res.status(404).json({ error: 'مش موجود' });
  if (reqRow.rows[0].to_user !== req.user.id) return res.status(403).json({ error: 'مش طلبك' });

  const result = await pool.query(
    `UPDATE requests SET status = 'delivered', delivered_at = NOW(), delivery_note = $1 WHERE id = $2 RETURNING *`,
    [delivery_note || null, req.params.id]
  );
  await notify(reqRow.rows[0].from_user, `${req.user.username} سلّم: ${reqRow.rows[0].title}`, 'delivered', '/requests');
  res.json(result.rows[0]);
});

// قبول التسليم (اللي طلب يقفل الطلب)
router.patch('/:id/accept', auth, async (req, res) => {
  const reqRow = await pool.query('SELECT * FROM requests WHERE id = $1', [req.params.id]);
  if (!reqRow.rows[0]) return res.status(404).json({ error: 'مش موجود' });
  if (reqRow.rows[0].from_user !== req.user.id) return res.status(403).json({ error: 'مش من حقك' });
  const result = await pool.query(`UPDATE requests SET status = 'done' WHERE id = $1 RETURNING *`, [req.params.id]);
  await notify(reqRow.rows[0].to_user, `تم قبول تسليمك: ${reqRow.rows[0].title}`, 'info', '/requests');
  res.json(result.rows[0]);
});

// حذف طلب
router.delete('/:id', auth, async (req, res) => {
  const reqRow = await pool.query('SELECT * FROM requests WHERE id = $1', [req.params.id]);
  if (!reqRow.rows[0]) return res.status(404).json({ error: 'مش موجود' });
  if (reqRow.rows[0].from_user !== req.user.id) return res.status(403).json({ error: 'اللي بعت الطلب بس يقدر يمسحه' });
  await pool.query('DELETE FROM requests WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

module.exports = router;
