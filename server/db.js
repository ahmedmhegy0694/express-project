// Persistence layer with two interchangeable backends:
//   • Postgres  — used when DATABASE_URL is set (e.g. on Render).
//   • JSON file — local-dev fallback, no database required.
// All functions are async so the two backends share one interface.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const USE_PG = Boolean(process.env.DATABASE_URL);

// ---- Postgres backend ----------------------------------------------------

let pool = null;

async function pg() {
  if (!pool) {
    const { default: Pg } = await import('pg');
    pool = new Pg.Pool({
      connectionString: process.env.DATABASE_URL,
      // Managed Postgres (Render/Heroku) requires SSL; allow self-signed.
      ssl: process.env.PGSSL === 'disable' ? false : { rejectUnauthorized: false },
    });
  }
  return pool;
}

async function initPg() {
  const db = await pg();
  await db.query(`
    CREATE TABLE IF NOT EXISTS users (
      id   TEXT PRIMARY KEY,
      data JSONB NOT NULL
    );
  `);
  await db.query(`
    CREATE TABLE IF NOT EXISTS logs (
      user_id  TEXT NOT NULL,
      day      TEXT NOT NULL,
      food     INTEGER NOT NULL,
      exercise INTEGER NOT NULL,
      PRIMARY KEY (user_id, day)
    );
  `);
}

// ---- JSON-file backend ---------------------------------------------------

const DATA_DIR = join(__dirname, '..', 'data');
const DB_PATH = join(DATA_DIR, 'db.json');
const EMPTY = { users: {}, logs: {} };

function readFileDb() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  if (!existsSync(DB_PATH)) return structuredClone(EMPTY);
  try {
    return JSON.parse(readFileSync(DB_PATH, 'utf8'));
  } catch {
    return structuredClone(EMPTY);
  }
}
function writeFileDb(db) {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

// ---- public API ----------------------------------------------------------

export async function initDb() {
  if (USE_PG) {
    await initPg();
    console.log('Storage: Postgres');
  } else {
    console.log('Storage: JSON file (data/db.json)');
  }
}

export async function getUser(id) {
  if (USE_PG) {
    const db = await pg();
    const { rows } = await db.query('SELECT data FROM users WHERE id = $1', [id]);
    return rows[0]?.data ?? null;
  }
  return readFileDb().users[id] || null;
}

export async function saveUser(user) {
  if (USE_PG) {
    const db = await pg();
    await db.query(
      `INSERT INTO users (id, data) VALUES ($1, $2)
       ON CONFLICT (id) DO UPDATE SET data = EXCLUDED.data`,
      [user.id, user]
    );
    return user;
  }
  const db = readFileDb();
  db.users[user.id] = user;
  if (!db.logs[user.id]) db.logs[user.id] = {};
  writeFileDb(db);
  return user;
}

// All logged days for a user, keyed by YYYY-MM-DD.
export async function getLogs(userId) {
  if (USE_PG) {
    const db = await pg();
    const { rows } = await db.query(
      'SELECT day, food, exercise FROM logs WHERE user_id = $1',
      [userId]
    );
    const out = {};
    for (const r of rows) out[r.day] = { food: r.food, exercise: r.exercise };
    return out;
  }
  return readFileDb().logs[userId] || {};
}

// Upsert a single day. Passing entry === null removes the override.
export async function saveLog(userId, date, entry) {
  if (USE_PG) {
    const db = await pg();
    if (entry == null) {
      await db.query('DELETE FROM logs WHERE user_id = $1 AND day = $2', [userId, date]);
      return null;
    }
    await db.query(
      `INSERT INTO logs (user_id, day, food, exercise) VALUES ($1, $2, $3, $4)
       ON CONFLICT (user_id, day) DO UPDATE SET food = EXCLUDED.food, exercise = EXCLUDED.exercise`,
      [userId, date, entry.food, entry.exercise]
    );
    return entry;
  }
  const db = readFileDb();
  if (!db.logs[userId]) db.logs[userId] = {};
  if (entry == null) {
    delete db.logs[userId][date];
  } else {
    db.logs[userId][date] = entry;
  }
  writeFileDb(db);
  return db.logs[userId][date] || null;
}
