// Client-side calorie math. Mirrors server/calories.js so the calendar can
// recompute instantly as the user types, without a round-trip.

export const KCAL_PER_KG = 7700;
export const KCAL_PER_LB = 3500;

export const ACTIVITY_OPTIONS = [
  { value: 'sedentary', label: 'Sedentary', hint: 'Little or no exercise' },
  { value: 'light', label: 'Lightly active', hint: 'Light exercise 1-3 days/week' },
  { value: 'moderate', label: 'Moderately active', hint: 'Moderate exercise 3-5 days/week' },
  { value: 'active', label: 'Very active', hint: 'Hard exercise 6-7 days/week' },
  { value: 'very_active', label: 'Extra active', hint: 'Hard daily exercise or physical job' },
];

// --- date helpers ---------------------------------------------------------

export function ymd(date) {
  const y = date.getFullYear();
  const m = String(date.getMonth() + 1).padStart(2, '0');
  const d = String(date.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function daysInMonth(year, month /* 0-indexed */) {
  return new Date(year, month + 1, 0).getDate();
}

export const MONTH_NAMES = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
];

// --- per-day model --------------------------------------------------------

// The deficit for one day. By default food == maintenance and exercise == 0,
// which yields a deficit of 0. Eating less or exercising more grows it.
export function dayDeficit({ food, exercise }, maintenance) {
  return maintenance - food + exercise;
}

// Resolve a day's values, falling back to defaults when not logged.
export function resolveDay(logs, dateKey, maintenance) {
  const entry = logs[dateKey];
  return {
    food: entry ? entry.food : maintenance,
    exercise: entry ? entry.exercise : 0,
    logged: Boolean(entry),
  };
}

// --- weight conversions ---------------------------------------------------

export function kgToDisplay(kg, units) {
  return units === 'imperial' ? kg * 2.2046226218 : kg;
}

export function kcalToWeight(kcal, units) {
  return units === 'imperial' ? kcal / KCAL_PER_LB : kcal / KCAL_PER_KG;
}

export function weightUnit(units) {
  return units === 'imperial' ? 'lb' : 'kg';
}

// --- month aggregation ----------------------------------------------------

// Build a full month of day objects plus weekly + monthly rollups.
// Weeks are calendar weeks starting Sunday, clipped to the month.
export function buildMonth({ year, month, logs, maintenance, units }) {
  const total = daysInMonth(year, month);
  const days = [];

  for (let d = 1; d <= total; d++) {
    const date = new Date(year, month, d);
    const key = ymd(date);
    const resolved = resolveDay(logs, key, maintenance);
    const deficit = dayDeficit(resolved, maintenance);
    days.push({
      day: d,
      key,
      weekday: date.getDay(), // 0 = Sun
      ...resolved,
      deficit,
    });
  }

  // Group into weeks (Sun-Sat) for the weekly deficit summaries.
  const weeks = [];
  let current = null;
  for (const day of days) {
    if (day.weekday === 0 || current === null) {
      current = { days: [], deficit: 0 };
      weeks.push(current);
    }
    current.days.push(day);
    current.deficit += day.deficit;
  }
  for (const w of weeks) {
    w.weightChange = kcalToWeight(w.deficit, units);
  }

  const totalDeficit = days.reduce((s, d) => s + d.deficit, 0);
  const loggedCount = days.filter((d) => d.logged).length;

  return {
    days,
    weeks,
    totalDeficit,
    weightChange: kcalToWeight(totalDeficit, units),
    loggedCount,
  };
}
