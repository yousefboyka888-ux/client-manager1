const router = require('express').Router();
const { pool } = require('../db');
const { auth } = require('../middleware/auth');

// إشعارات اليوزر
router.get('/', auth, async (req, res) => {
  const result = await pool.query(
    'SELECT * FROM notifications WHERE user_id = $1 ORDER BY created_at DESC LIMIT 50',
    [req.user.id]
  );
  res.json(result.rows);
});

// عدد غير المقروء
router.get('/unseen-count', auth, async (req, res) => {
  const result = await pool.query(
    'SELECT COUNT(*) FROM notifications WHERE user_id = $1 AND seen = false',
    [req.user.id]
  );
  res.json({ count: parseInt(result.rows[0].count) });
});

// تعليم الكل كمقروء
router.patch('/seen', auth, async (req, res) => {
  await pool.query('UPDATE notifications SET seen = true WHERE user_id = $1', [req.user.id]);
  res.json({ ok: true });
});

module.exports = router;
