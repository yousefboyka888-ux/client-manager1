const router = require('express').Router();
const { pool } = require('../db');
const { auth } = require('../middleware/auth');

// checkpoints لعميل معين
router.get('/client/:clientId', auth, async (req, res) => {
  const result = await pool.query(
    `SELECT cp.*, u.username as done_by_name, cb.username as created_by_name
     FROM checkpoints cp
     LEFT JOIN users u ON cp.done_by = u.id
     LEFT JOIN users cb ON cp.created_by = cb.id
     WHERE cp.client_id = $1 ORDER BY cp.created_at`,
    [req.params.clientId]
  );
  res.json(result.rows);
});

// إضافة checkpoint
router.post('/', auth, async (req, res) => {
  const { client_id, title, description } = req.body;
  if (!client_id || !title) return res.status(400).json({ error: 'client_id and title required' });
  const result = await pool.query(
    'INSERT INTO checkpoints (client_id, title, description, created_by) VALUES ($1, $2, $3, $4) RETURNING *',
    [client_id, title, description || null, req.user.id]
  );
  res.json(result.rows[0]);
});

// toggle done
router.patch('/:id/toggle', auth, async (req, res) => {
  const cp = await pool.query('SELECT done FROM checkpoints WHERE id = $1', [req.params.id]);
  if (!cp.rows[0]) return res.status(404).json({ error: 'Not found' });
  const newDone = !cp.rows[0].done;
  const result = await pool.query(
    'UPDATE checkpoints SET done=$1, done_at=$2, done_by=$3 WHERE id=$4 RETURNING *',
    [newDone, newDone ? new Date() : null, newDone ? req.user.id : null, req.params.id]
  );
  res.json(result.rows[0]);
});

// حذف checkpoint
router.delete('/:id', auth, async (req, res) => {
  await pool.query('DELETE FROM checkpoints WHERE id = $1', [req.params.id]);
  res.json({ ok: true });
});

module.exports = router;
