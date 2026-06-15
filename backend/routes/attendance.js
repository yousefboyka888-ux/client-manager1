const router = require('express').Router();
const { pool } = require('../db');
const { auth, adminOnly } = require('../middleware/auth');

// حالة اليوم للمستخدم الحالي (هل عمل تشيك إن النهاردة؟)
router.get('/today', auth, async (req, res) => {
  const result = await pool.query(
    `SELECT * FROM attendance WHERE user_id = $1 AND work_date = CURRENT_DATE ORDER BY id DESC LIMIT 1`,
    [req.user.id]
  );
  res.json(result.rows[0] || null);
});

// تسجيل دخول
router.post('/checkin', auth, async (req, res) => {
  // لو فيه سجل النهاردة لسه مفتوح (مفيش خروج)، ما نعملش جديد
  const existing = await pool.query(
    `SELECT * FROM attendance WHERE user_id = $1 AND work_date = CURRENT_DATE AND check_out IS NULL ORDER BY id DESC LIMIT 1`,
    [req.user.id]
  );
  if (existing.rows[0]) return res.json(existing.rows[0]);

  const result = await pool.query(
    `INSERT INTO attendance (user_id, check_in, work_date) VALUES ($1, NOW(), CURRENT_DATE) RETURNING *`,
    [req.user.id]
  );
  res.json(result.rows[0]);
});

// تسجيل خروج
router.post('/checkout', auth, async (req, res) => {
  const open = await pool.query(
    `SELECT * FROM attendance WHERE user_id = $1 AND check_out IS NULL ORDER BY id DESC LIMIT 1`,
    [req.user.id]
  );
  if (!open.rows[0]) return res.status(400).json({ error: 'لازم تسجل دخول الأول' });

  const result = await pool.query(
    `UPDATE attendance SET check_out = NOW() WHERE id = $1 RETURNING *`,
    [open.rows[0].id]
  );
  res.json(result.rows[0]);
});

// سجل كل الحضور (admin بس)
router.get('/log', auth, adminOnly, async (req, res) => {
  const result = await pool.query(`
    SELECT a.*, u.username, u.role
    FROM attendance a
    JOIN users u ON a.user_id = u.id
    ORDER BY a.work_date DESC, a.check_in DESC
    LIMIT 200
  `);
  res.json(result.rows);
});

module.exports = router;
