import express from 'express';
import { randomUUID } from 'node:crypto';
import { dirname, join } from 'node:path';
import { fileURLToPath } from 'node:url';
import { existsSync } from 'node:fs';

import { buildProfile } from './calories.js';
import { getUser, saveUser, getLogs, saveLog } from './db.js';

const __dirname = dirname(fileURLToPath(import.meta.url));
const app = express();
const PORT = process.env.PORT || 3001;

app.use(express.json());

// ---- API ----------------------------------------------------------------

const REQUIRED_FIELDS = [
  'name',
  'sex',
  'age',
  'heightCm',
  'weightKg',
  'activityLevel',
  'goalWeightKg',
  'startDate',
  'targetDate',
];

function validateProfileInput(body) {
  const errors = [];
  for (const f of REQUIRED_FIELDS) {
    if (body[f] === undefined || body[f] === null || body[f] === '') {
      errors.push(`Missing field: ${f}`);
    }
  }
  if (body.sex && !['male', 'female'].includes(body.sex)) {
    errors.push('sex must be "male" or "female"');
  }
  if (Number(body.age) <= 0 || Number(body.age) > 120) errors.push('age out of range');
  if (Number(body.heightCm) <= 0) errors.push('heightCm must be positive');
  if (Number(body.weightKg) <= 0) errors.push('weightKg must be positive');
  if (new Date(body.targetDate) <= new Date(body.startDate)) {
    errors.push('targetDate must be after startDate');
  }
  return errors;
}

// Create a new profile (and the user record).
app.post('/api/profile', (req, res) => {
  const b = req.body || {};
  const errors = validateProfileInput(b);
  if (errors.length) return res.status(400).json({ errors });

  const input = {
    sex: b.sex,
    age: Number(b.age),
    heightCm: Number(b.heightCm),
    weightKg: Number(b.weightKg),
    goalWeightKg: Number(b.goalWeightKg),
    activityLevel: b.activityLevel,
    startDate: b.startDate,
    targetDate: b.targetDate,
  };

  const derived = buildProfile(input);
  const user = {
    id: b.id || randomUUID(),
    name: b.name,
    units: b.units === 'imperial' ? 'imperial' : 'metric',
    ...input,
    ...derived,
    updatedAt: new Date().toISOString(),
  };
  saveUser(user);
  res.json(user);
});

// Fetch a profile.
app.get('/api/profile/:id', (req, res) => {
  const user = getUser(req.params.id);
  if (!user) return res.status(404).json({ error: 'Not found' });
  res.json(user);
});

// All day-logs for a user.
app.get('/api/logs/:userId', (req, res) => {
  if (!getUser(req.params.userId)) return res.status(404).json({ error: 'Unknown user' });
  res.json(getLogs(req.params.userId));
});

// Upsert one day. Body: { food, exercise } (numbers) or { reset: true }.
app.put('/api/logs/:userId/:date', (req, res) => {
  const { userId, date } = req.params;
  if (!getUser(userId)) return res.status(404).json({ error: 'Unknown user' });
  if (!/^\d{4}-\d{2}-\d{2}$/.test(date)) {
    return res.status(400).json({ error: 'date must be YYYY-MM-DD' });
  }
  if (req.body?.reset) {
    saveLog(userId, date, null);
    return res.json({ date, reset: true });
  }
  const food = Number(req.body?.food);
  const exercise = Number(req.body?.exercise);
  if (!Number.isFinite(food) || !Number.isFinite(exercise) || food < 0 || exercise < 0) {
    return res.status(400).json({ error: 'food and exercise must be non-negative numbers' });
  }
  const saved = saveLog(userId, date, { food: Math.round(food), exercise: Math.round(exercise) });
  res.json({ date, ...saved });
});

// ---- Static client (production) -----------------------------------------

const clientDist = join(__dirname, '..', 'client', 'dist');
if (existsSync(clientDist)) {
  app.use(express.static(clientDist));
  // SPA fallback for non-API routes.
  app.get(/^(?!\/api).*/, (_req, res) => {
    res.sendFile(join(clientDist, 'index.html'));
  });
}

app.listen(PORT, () => {
  console.log(`Calories Tracker server listening on http://localhost:${PORT}`);
});
