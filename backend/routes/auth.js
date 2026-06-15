const router = require('express').Router();
const bcrypt = require('bcryptjs');
const jwt = require('jsonwebtoken');
const { pool } = require('../db');
const { auth, adminOnly } = require('../middleware/auth');

// تسجيل أول مرة (admin فقط يقدر يضيف ناس)
router.post('/register', auth, adminOnly, async (req, res) => {
  try {
    const { username, password, role = 'member' } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Username and password required' });
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3) RETURNING id, username, role',
      [username, hash, role]
    );
    res.json(result.rows[0]);
  } catch (e) {
    if (e.code === '23505') return res.status(400).json({ error: 'Username already exists' });
    res.status(500).json({ error: e.message });
  }
});

// أول تشغيل — إنشاء admin لو مفيش يوزر
router.post('/setup', async (req, res) => {
  try {
    const check = await pool.query('SELECT COUNT(*) FROM users');
    if (parseInt(check.rows[0].count) > 0) return res.status(400).json({ error: 'Setup already done' });
    const { username, password } = req.body;
    if (!username || !password) return res.status(400).json({ error: 'Required' });
    const hash = await bcrypt.hash(password, 10);
    const result = await pool.query(
      'INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3) RETURNING id, username, role',
      [username, hash, 'admin']
    );
    res.json({ message: 'Admin created', user: result.rows[0] });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// لوجين
router.post('/login', async (req, res) => {
  try {
    const { username, password } = req.body;
    const result = await pool.query('SELECT * FROM users WHERE username = $1', [username]);
    const user = result.rows[0];
    if (!user || !(await bcrypt.compare(password, user.password_hash)))
      return res.status(401).json({ error: 'Wrong username or password' });
    const token = jwt.sign({ id: user.id, username: user.username, role: user.role }, process.env.JWT_SECRET, { expiresIn: '30d' });
    res.json({ token, user: { id: user.id, username: user.username, role: user.role } });
  } catch (e) {
    res.status(500).json({ error: e.message });
  }
});

// بيانات اليوزر الحالي
router.get('/me', auth, async (req, res) => {
  const result = await pool.query('SELECT id, username, role, created_at FROM users WHERE id = $1', [req.user.id]);
  res.json(result.rows[0]);
});

// قايمة الفريق (لأي عضو — للطلبات) — أسماء وأدوار بس
router.get('/team', auth, async (req, res) => {
  const result = await pool.query('SELECT id, username, role FROM users ORDER BY username');
  res.json(result.rows);
});

// قايمة اليوزرز (admin فقط)
router.get('/users', auth, adminOnly, async (req, res) => {
  const result = await pool.query('SELECT id, username, role, created_at FROM users ORDER BY created_at');
  res.json(result.rows);
});

// تعديل دور يوزر (admin فقط)
router.patch('/users/:id/role', auth, adminOnly, async (req, res) => {
  const { role } = req.body;
  const valid = ['admin', 'content_creator', 'media_buyer', 'moderator'];
  if (!valid.includes(role)) return res.status(400).json({ error: 'دور غير صحيح' });
  if (parseInt(req.params.id) === req.user.id && role !== 'admin')
    return res.status(400).json({ error: 'مش تقدر تغير دورك أنت' });
  const result = await pool.query(
    'UPDATE users SET role = $1 WHERE id = $2 RETURNING id, username, role',
    [role, req.params.id]
  );
  res.json(result.rows[0]);
});

// حذف يوزر (admin فقط)
router.delete('/users/:id', auth, adminOnly, async (req, res) => {
  if (parseInt(req.params.id) === req.user.id) return res.status(400).json({ error: "Can't delete yourself" });
  await pool.query('DELETE FROM users WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

module.exports = router;
