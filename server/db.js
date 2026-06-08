// Tiny JSON-file persistence layer. No external dependencies.
// Stores everything in data/db.json. Good enough for a single-instance app.
import { readFileSync, writeFileSync, existsSync, mkdirSync } from 'node:fs';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = dirname(fileURLToPath(import.meta.url));
const DATA_DIR = join(__dirname, '..', 'data');
const DB_PATH = join(DATA_DIR, 'db.json');

const EMPTY = { users: {}, logs: {} };

function ensureFile() {
  if (!existsSync(DATA_DIR)) mkdirSync(DATA_DIR, { recursive: true });
  if (!existsSync(DB_PATH)) writeFileSync(DB_PATH, JSON.stringify(EMPTY, null, 2));
}

function read() {
  ensureFile();
  try {
    return JSON.parse(readFileSync(DB_PATH, 'utf8'));
  } catch {
    return structuredClone(EMPTY);
  }
}

function write(db) {
  ensureFile();
  writeFileSync(DB_PATH, JSON.stringify(db, null, 2));
}

export function getUser(id) {
  return read().users[id] || null;
}

export function saveUser(user) {
  const db = read();
  db.users[user.id] = user;
  if (!db.logs[user.id]) db.logs[user.id] = {};
  write(db);
  return user;
}

// All logged days for a user, keyed by YYYY-MM-DD.
export function getLogs(userId) {
  return read().logs[userId] || {};
}

// Upsert a single day. Passing food/exercise of null removes the override.
export function saveLog(userId, date, entry) {
  const db = read();
  if (!db.logs[userId]) db.logs[userId] = {};
  if (entry == null) {
    delete db.logs[userId][date];
  } else {
    db.logs[userId][date] = entry;
  }
  write(db);
  return db.logs[userId][date] || null;
}
