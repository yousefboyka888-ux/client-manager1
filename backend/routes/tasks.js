const router = require('express').Router();
const { pool } = require('../db');
const { auth } = require('../middleware/auth');

// إضافة تاسك
router.post('/', auth, async (req, res) => {
  const { client_id, name, type, due_date } = req.body;
  if (!client_id || !name) return res.status(400).json({ error: 'client_id and name required' });
  const result = await pool.query(
    'INSERT INTO tasks (client_id, name, type, due_date, created_by) VALUES ($1, $2, $3, $4, $5) RETURNING *',
    [client_id, name, type || 'ديزاين', due_date || null, req.user.id]
  );
  res.json(result.rows[0]);
});

// تعديل تاسك (الاسم أو النوع أو التاريخ)
router.put('/:id', auth, async (req, res) => {
  const { name, type, due_date } = req.body;
  const result = await pool.query(
    'UPDATE tasks SET name = COALESCE($1, name), type = COALESCE($2, type), due_date = $3 WHERE id = $4 RETURNING *',
    [name, type, due_date || null, req.params.id]
  );
  res.json(result.rows[0]);
});

// تحديث تاريخ التاسك بس
router.patch('/:id/date', auth, async (req, res) => {
  const { due_date } = req.body;
  const result = await pool.query(
    'UPDATE tasks SET due_date = $1 WHERE id = $2 RETURNING *',
    [due_date || null, req.params.id]
  );
  res.json(result.rows[0]);
});

// تشيك / أن تشيك تاسك
router.patch('/:id/toggle', auth, async (req, res) => {
  const task = await pool.query('SELECT done FROM tasks WHERE id = $1', [req.params.id]);
  if (!task.rows[0]) return res.status(404).json({ error: 'Not found' });
  const newDone = !task.rows[0].done;
  const result = await pool.query(
    'UPDATE tasks SET done = $1, done_at = $2, done_by = $3 WHERE id = $4 RETURNING *',
    [newDone, newDone ? new Date() : null, newDone ? req.user.id : null, req.params.id]
  );
  res.json(result.rows[0]);
});

// حذف تاسك
router.delete('/:id', auth, async (req, res) => {
  await pool.query('DELETE FROM tasks WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

module.exports = router;
