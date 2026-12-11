'use strict';

const fs = require('fs');
const path = require('path');
const express = require('express');
const mariadb = require('mariadb');

function loadEnvFile(filePath) {
  if (!fs.existsSync(filePath)) return;
  const lines = fs.readFileSync(filePath, 'utf8').split(/\r?\n/);
  for (const line of lines) {
    const trimmed = line.trim();
    if (!trimmed || trimmed.startsWith('#')) continue;
    const eqIndex = trimmed.indexOf('=');
    if (eqIndex === -1) continue;
    const key = trimmed.slice(0, eqIndex).trim();
    const val = trimmed.slice(eqIndex + 1).trim();
    if (!(key in process.env)) {
      process.env[key] = val;
    }
  }
}

loadEnvFile(path.join(__dirname, '.env'));

const PORT = Number(process.env.PORT) || 3000;
const HOST = process.env.HOST || '0.0.0.0';

const pool = mariadb.createPool({
  host: process.env.DB_HOST || '127.0.0.1',
  port: Number(process.env.DB_PORT) || 3306,
  user: process.env.DB_USER || 'capstone_app',
  password: process.env.DB_PASSWORD || '',
  database: process.env.DB_NAME || 'light_sleep_capstone',
  connectionLimit: 5
});

const app = express();
app.use(express.json({ limit: '32kb' }));
app.use(express.urlencoded({ extended: false, limit: '32kb' }));

// Explicitly serve only public frontend assets (never .env, schema.sql, or server.js)
const PUBLIC_FILES = new Map([
  ['/', 'index.html'],
  ['/index.html', 'index.html'],
  ['/styles.css', 'styles.css'],
  ['/script.js', 'script.js']
]);

app.get(Array.from(PUBLIC_FILES.keys()), (req, res) => {
  const filename = PUBLIC_FILES.get(req.path);
  res.sendFile(path.join(__dirname, filename));
});

app.get('/api/health', async (_req, res) => {
  let conn;
  try {
    conn = await pool.getConnection();
    await conn.query('SELECT 1');
    res.json({ ok: true, database: 'connected' });
  } catch (err) {
    console.error('Health check failed:', err.message);
    res.status(503).json({ ok: false, database: 'unavailable' });
  } finally {
    if (conn) conn.release();
  }
});

app.post('/api/waitlist', async (req, res) => {
  const email = typeof req.body.email === 'string' ? req.body.email.trim().toLowerCase() : '';
  const isStudent =
    req.body.gallaudet_student === true ||
    req.body.gallaudet_student === 'yes' ||
    req.body.gallaudet_student === 'on' ||
    req.body.gallaudet_student === '1';

  if (!email || email.length > 255 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    return res.status(400).json({
      ok: false,
      field: 'email',
      message: 'Please enter a valid email address (for example, name@gallaudet.edu).'
    });
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.query(
      `INSERT INTO waitlist_signups (email, is_gallaudet_student)
       VALUES (?, ?)
       ON DUPLICATE KEY UPDATE is_gallaudet_student = VALUES(is_gallaudet_student)`,
      [email, isStudent ? 1 : 0]
    );
    return res.status(201).json({
      ok: true,
      message: 'Thanks! You are on the waitlist. We will notify you when the survey opens.'
    });
  } catch (err) {
    console.error('Waitlist insert error:', err.message);
    return res.status(500).json({
      ok: false,
      message: 'Sorry, we could not save your waitlist request right now. Please try again.'
    });
  } finally {
    if (conn) conn.release();
  }
});

app.post('/api/feedback', async (req, res) => {
  const wasConfusing = typeof req.body.was_confusing === 'string' ? req.body.was_confusing.trim() : '';
  const confusingDetails =
    typeof req.body.confusing_details === 'string' ? req.body.confusing_details.trim() : '';
  const draftLength = Number(req.body.draft_length);
  const extraHabits =
    typeof req.body.extra_habits === 'string' ? req.body.extra_habits.trim() : '';

  if (!['yes', 'no', 'not_sure'].includes(wasConfusing)) {
    return res.status(400).json({
      ok: false,
      field: 'was_confusing',
      message: 'Please select Yes, No, or Not sure.'
    });
  }

  if (wasConfusing === 'yes' && !confusingDetails) {
    return res.status(400).json({
      ok: false,
      field: 'confusing_details',
      message: 'You selected Yes. Please tell us which question was confusing or what is missing.'
    });
  }

  if (!Number.isInteger(draftLength) || draftLength < 1 || draftLength > 5) {
    return res.status(400).json({
      ok: false,
      field: 'draft_length',
      message: 'Please pick a number from 1 (Too short) to 5 (Too long).'
    });
  }

  if (confusingDetails.length > 2000 || extraHabits.length > 2000) {
    return res.status(400).json({
      ok: false,
      message: 'Please keep text responses under 2,000 characters.'
    });
  }

  let conn;
  try {
    conn = await pool.getConnection();
    await conn.query(
      `INSERT INTO draft_feedback (was_confusing, confusing_details, draft_length, extra_habits)
       VALUES (?, ?, ?, ?)`,
      [wasConfusing, confusingDetails || null, draftLength, extraHabits || null]
    );
    return res.status(201).json({
      ok: true,
      message: 'Thanks! Your draft feedback has been saved.'
    });
  } catch (err) {
    console.error('Feedback insert error:', err.message);
    return res.status(500).json({
      ok: false,
      message: 'Sorry, we could not save your feedback right now. Please try again.'
    });
  } finally {
    if (conn) conn.release();
  }
});

app.listen(PORT, HOST, () => {
  console.log(`Server listening on http://localhost:${PORT}`);
});
