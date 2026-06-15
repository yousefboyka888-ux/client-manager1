const { Pool } = require('pg');
require('dotenv').config();

const pool = new Pool({
  connectionString: process.env.DATABASE_URL,
  ssl: process.env.DATABASE_URL && process.env.DATABASE_URL.includes('localhost')
    ? false
    : { rejectUnauthorized: false },
});

const initDB = async () => {
  await pool.query(`
    CREATE TABLE IF NOT EXISTS users (
      id SERIAL PRIMARY KEY,
      username VARCHAR(50) UNIQUE NOT NULL,
      password_hash TEXT NOT NULL,
      role VARCHAR(20) DEFAULT 'member',
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS packages (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      category VARCHAR(50) NOT NULL,
      price NUMERIC(12,2) NOT NULL,
      original_price NUMERIC(12,2),
      includes_ads BOOLEAN DEFAULT false,
      ad_days INTEGER DEFAULT 0,
      ad_daily_rate NUMERIC(10,2) DEFAULT 0,
      details JSONB DEFAULT '[]',
      active BOOLEAN DEFAULT true,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS clients (
      id SERIAL PRIMARY KEY,
      name VARCHAR(100) NOT NULL,
      plan TEXT,
      package_id INTEGER REFERENCES packages(id),
      package_start_date DATE,
      package_end_date DATE,
      custom_package_name VARCHAR(200),
      custom_package_price NUMERIC(12,2),
      custom_package_includes_ads BOOLEAN DEFAULT false,
      custom_package_ad_days INTEGER DEFAULT 0,
      custom_package_ad_budget NUMERIC(12,2) DEFAULT 0,
      custom_package_details TEXT,
      created_by INTEGER REFERENCES users(id),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS tasks (
      id SERIAL PRIMARY KEY,
      client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      type VARCHAR(50) DEFAULT 'ديزاين',
      due_date DATE,
      done BOOLEAN DEFAULT false,
      done_at TIMESTAMPTZ,
      done_by INTEGER REFERENCES users(id),
      created_by INTEGER REFERENCES users(id),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS checkpoints (
      id SERIAL PRIMARY KEY,
      client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
      title TEXT NOT NULL,
      description TEXT,
      done BOOLEAN DEFAULT false,
      done_at TIMESTAMPTZ,
      done_by INTEGER REFERENCES users(id),
      created_by INTEGER REFERENCES users(id),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS ads (
      id SERIAL PRIMARY KEY,
      client_id INTEGER REFERENCES clients(id) ON DELETE CASCADE,
      name TEXT NOT NULL,
      budget NUMERIC(12,2) NOT NULL,
      tax_rate NUMERIC(5,2) DEFAULT 14.00,
      days INTEGER DEFAULT 0,
      daily_rate NUMERIC(10,2) DEFAULT 161,
      start_date DATE,
      end_date DATE,
      source VARCHAR(50) DEFAULT 'manual',
      created_by INTEGER REFERENCES users(id),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS costs (
      id SERIAL PRIMARY KEY,
      label TEXT NOT NULL,
      amount NUMERIC(12,2) NOT NULL,
      month INTEGER NOT NULL,
      year INTEGER NOT NULL,
      created_by INTEGER REFERENCES users(id),
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS attendance (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      check_in TIMESTAMPTZ,
      check_out TIMESTAMPTZ,
      work_date DATE DEFAULT CURRENT_DATE,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  // migrations آمنة للقواعد الموجودة بالفعل
  await pool.query(`ALTER TABLE tasks ADD COLUMN IF NOT EXISTS due_date DATE;`);
  await pool.query(`ALTER TABLE clients ADD COLUMN IF NOT EXISTS package_id INTEGER;`);
  await pool.query(`ALTER TABLE clients ADD COLUMN IF NOT EXISTS package_start_date DATE;`);
  await pool.query(`ALTER TABLE clients ADD COLUMN IF NOT EXISTS package_end_date DATE;`);
  await pool.query(`ALTER TABLE clients ADD COLUMN IF NOT EXISTS custom_package_name VARCHAR(200);`);
  await pool.query(`ALTER TABLE clients ADD COLUMN IF NOT EXISTS custom_package_price NUMERIC(12,2);`);
  await pool.query(`ALTER TABLE clients ADD COLUMN IF NOT EXISTS custom_package_includes_ads BOOLEAN DEFAULT false;`);
  await pool.query(`ALTER TABLE clients ADD COLUMN IF NOT EXISTS custom_package_ad_days INTEGER DEFAULT 0;`);
  await pool.query(`ALTER TABLE clients ADD COLUMN IF NOT EXISTS custom_package_ad_budget NUMERIC(12,2) DEFAULT 0;`);
  await pool.query(`ALTER TABLE clients ADD COLUMN IF NOT EXISTS custom_package_details TEXT;`);

  await pool.query(`ALTER TABLE ads ADD COLUMN IF NOT EXISTS start_date DATE;`);
  await pool.query(`ALTER TABLE ads ADD COLUMN IF NOT EXISTS end_date DATE;`);

  // جداول الطلبات والإشعارات
  await pool.query(`
    CREATE TABLE IF NOT EXISTS requests (
      id SERIAL PRIMARY KEY,
      from_user INTEGER REFERENCES users(id) ON DELETE CASCADE,
      to_user INTEGER REFERENCES users(id) ON DELETE CASCADE,
      type VARCHAR(50) NOT NULL,
      title TEXT NOT NULL,
      description TEXT,
      due_at TIMESTAMPTZ NOT NULL,
      status VARCHAR(20) DEFAULT 'pending',
      delivered_at TIMESTAMPTZ,
      delivery_note TEXT,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );

    CREATE TABLE IF NOT EXISTS notifications (
      id SERIAL PRIMARY KEY,
      user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
      message TEXT NOT NULL,
      type VARCHAR(40) DEFAULT 'info',
      link VARCHAR(100),
      seen BOOLEAN DEFAULT false,
      created_at TIMESTAMPTZ DEFAULT NOW()
    );
  `);

  await seedPackages();
  await seedAdmin();

  // توليد إعلانات للعملاء القدام اللي عندهم باكيدج فيها إعلان ولسه مفيش ليهم صف إعلان
  await pool.query(`
    INSERT INTO ads (client_id, name, budget, tax_rate, days, daily_rate, source, created_by)
    SELECT c.id, 'إعلان باكيدج ' || p.name,
           p.ad_daily_rate * p.ad_days, 14, p.ad_days, p.ad_daily_rate, 'package', c.created_by
    FROM clients c
    JOIN packages p ON c.package_id = p.id
    WHERE p.includes_ads = true AND p.ad_days > 0
      AND NOT EXISTS (SELECT 1 FROM ads a WHERE a.client_id = c.id AND a.source = 'package')
  `);

  console.log('✅ Database initialized');
};

const seedAdmin = async () => {
  const bcrypt = require('bcryptjs');
  const adminUser = process.env.ADMIN_USERNAME;
  const adminPass = process.env.ADMIN_PASSWORD;
  if (!adminUser || !adminPass) return;

  const check = await pool.query('SELECT COUNT(*) FROM users');
  if (parseInt(check.rows[0].count) > 0) return;

  const hash = await bcrypt.hash(adminPass, 10);
  await pool.query(
    'INSERT INTO users (username, password_hash, role) VALUES ($1, $2, $3)',
    [adminUser, hash, 'admin']
  );
  console.log(`✅ Admin user "${adminUser}" created`);
};

const seedPackages = async () => {
  const check = await pool.query('SELECT COUNT(*) FROM packages');
  if (parseInt(check.rows[0].count) > 0) return;

  const packages = [
    {
      name: 'Starter Package',
      category: 'large_with_ads',
      price: 4850, original_price: 6900,
      includes_ads: true, ad_days: 7, ad_daily_rate: 161,
      details: JSON.stringify([
        '10 تصميم احترافي',
        '2 فيديو ريلز - مونتاج + فويس أوفر',
        '2 شورت فيديوز AI',
        '4 ستوريز',
        '12 كتابة محتوى',
        'خطة انتشار وتفاعل',
        '7 أيام إعلان ممول'
      ])
    },
    {
      name: 'Growth Package',
      category: 'large_with_ads',
      price: 5800, original_price: 8300,
      includes_ads: true, ad_days: 10, ad_daily_rate: 161,
      details: JSON.stringify([
        '12 تصميم احترافي',
        '12 كتابة محتوى',
        '4 فيديوهات Reels - مونتاج احترافي + فويس أوفر',
        '4 شورت فيديوز AI',
        '6 ستوريز',
        'خطة محتوى شهرية',
        '10 أيام إعلان ممول'
      ])
    },
    {
      name: 'Premium Package',
      category: 'large_with_ads',
      price: 9800, original_price: 14000,
      includes_ads: true, ad_days: 12, ad_daily_rate: 161,
      details: JSON.stringify([
        '16 تصميم بوستات شهرياً',
        '16 كتابة محتوى',
        '8 فيديو Reels بريميوم + فويس أوفر',
        '6 شورت فيديوز AI',
        '8 ستوري',
        'خطة محتوى شهرية',
        'تحليل المنافسين وخطة تفوق',
        '12 يوم إعلان ممول'
      ])
    },
    {
      name: 'الباكيدج الصغير الأول',
      category: 'small_with_ads',
      price: 3000, original_price: null,
      includes_ads: true, ad_days: 3, ad_daily_rate: 100,
      details: JSON.stringify([
        '7 تصميمات',
        '1 فيديو (مونتاج)',
        '3 ستوريز',
        'خطة تسويقية وانتشار',
        'إعلان ممول 3 أيام'
      ])
    },
    {
      name: 'الباكيدج الصغير الثاني',
      category: 'small_with_ads',
      price: 3800, original_price: null,
      includes_ads: true, ad_days: 5, ad_daily_rate: 100,
      details: JSON.stringify([
        '9 تصاميم بوستات شهرياً',
        '2 فيديو ريلز Reels بمونتاج بسيط',
        '4 ستوريز',
        'خطة محتوى شهرية',
        'إعلان ممول 5 أيام'
      ])
    },
    { name: 'إعلان ممول - شهر (A)', category: 'ads_only', price: 6510, original_price: null, includes_ads: true, ad_days: 30, ad_daily_rate: 161, details: JSON.stringify(['إعلان ممول لمدة شهر كامل']) },
    { name: 'إعلان ممول - شهر (B)', category: 'ads_only', price: 8400, original_price: null, includes_ads: true, ad_days: 30, ad_daily_rate: 161, details: JSON.stringify(['إعلان ممول لمدة شهر كامل - بريميوم']) },
    { name: 'إعلان ممول - 10 أيام (A)', category: 'ads_only', price: 2170, original_price: null, includes_ads: true, ad_days: 10, ad_daily_rate: 161, details: JSON.stringify(['إعلان ممول 10 أيام']) },
    { name: 'إعلان ممول - 10 أيام (B)', category: 'ads_only', price: 3000, original_price: null, includes_ads: true, ad_days: 10, ad_daily_rate: 161, details: JSON.stringify(['إعلان ممول 10 أيام - بريميوم']) },
    { name: 'إعلان ممول - 15 يوم (A)', category: 'ads_only', price: 3255, original_price: null, includes_ads: true, ad_days: 15, ad_daily_rate: 161, details: JSON.stringify(['إعلان ممول 15 يوم']) },
    { name: 'إعلان ممول - 15 يوم (B)', category: 'ads_only', price: 4200, original_price: null, includes_ads: true, ad_days: 15, ad_daily_rate: 161, details: JSON.stringify(['إعلان ممول 15 يوم - بريميوم']) },
    { name: 'إعلان ممول - أسبوع (A)', category: 'ads_only', price: 1550, original_price: null, includes_ads: true, ad_days: 7, ad_daily_rate: 161, details: JSON.stringify(['إعلان ممول أسبوع']) },
    { name: 'إعلان ممول - أسبوع (B)', category: 'ads_only', price: 2000, original_price: null, includes_ads: true, ad_days: 7, ad_daily_rate: 161, details: JSON.stringify(['إعلان ممول أسبوع - بريميوم']) },
  ];

  for (const pkg of packages) {
    await pool.query(
      'INSERT INTO packages (name, category, price, original_price, includes_ads, ad_days, ad_daily_rate, details) VALUES ($1,$2,$3,$4,$5,$6,$7,$8)',
      [pkg.name, pkg.category, pkg.price, pkg.original_price, pkg.includes_ads, pkg.ad_days, pkg.ad_daily_rate, pkg.details]
    );
  }
  console.log('✅ Packages seeded');
};

module.exports = { pool, initDB };
