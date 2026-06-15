require('dotenv').config();
const express = require('express');
const cors = require('cors');
const path = require('path');
const { initDB } = require('./db');

const app = express();
app.use(cors());
app.use(express.json());

app.use('/api/auth', require('./routes/auth'));
app.use('/api/clients', require('./routes/clients'));
app.use('/api/tasks', require('./routes/tasks'));
app.use('/api/ads', require('./routes/ads'));
app.use('/api/packages', require('./routes/packages'));
app.use('/api/checkpoints', require('./routes/checkpoints'));
app.use('/api/costs', require('./routes/costs'));
app.use('/api/attendance', require('./routes/attendance'));
app.use('/api/requests', require('./routes/requests'));
app.use('/api/notifications', require('./routes/notifications'));

app.get('/api/health', (req, res) => res.json({ status: 'ok', time: new Date() }));

// يقدّم الـ frontend (React build) من نفس السيرفر
const fs = require('fs');
const buildPath = path.join(__dirname, '../frontend/build');
const indexPath = path.join(buildPath, 'index.html');

if (fs.existsSync(indexPath)) {
  console.log('✅ Frontend build found at:', buildPath);
  app.use(express.static(buildPath));
  app.get('*', (req, res) => {
    res.sendFile(indexPath);
  });
} else {
  console.error('❌ Frontend build NOT found at:', buildPath);
  app.get('*', (req, res) => {
    res.status(200).send('Backend is running, but frontend build is missing. Check build command.');
  });
}

const PORT = process.env.PORT || 3001;

initDB().then(() => {
  app.listen(PORT, () => console.log(`🚀 Server running on port ${PORT}`));
}).catch(err => {
  console.error('❌ DB init failed:', err.message);
  process.exit(1);
});

