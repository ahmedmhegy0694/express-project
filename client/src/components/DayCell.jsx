import { useEffect, useState } from 'react';

// One day on the calendar: editable food + exercise, live deficit readout.
// Food defaults to maintenance and exercise to 0 (deficit 0) until edited.
export default function DayCell({ day, maintenance, isToday, onUpdateDay, onResetDay }) {
  const [food, setFood] = useState(String(day.food));
  const [exercise, setExercise] = useState(String(day.exercise));

  // Keep local inputs in sync if the resolved day changes (e.g. reset).
  useEffect(() => {
    setFood(String(day.food));
    setExercise(String(day.exercise));
  }, [day.food, day.exercise]);

  function commit(nextFood, nextExercise) {
    const f = clampNum(nextFood, maintenance);
    const e = clampNum(nextExercise, 0);
    onUpdateDay(day.key, { food: f, exercise: e });
  }

  const deficit = maintenance - Number(food || 0) + Number(exercise || 0);
  const isLoss = deficit >= 0;

  return (
    <div className={`day-cell ${day.logged ? 'logged' : ''} ${isToday ? 'today' : ''}`}>
      <div className="day-head">
        <span className="day-num">{day.day}</span>
        {day.logged && (
          <button
            className="day-reset"
            title="Reset to default"
            onClick={() => onResetDay(day.key)}
          >
            ↺
          </button>
        )}
      </div>

      <label className="day-input">
        <span className="day-input-label">🍽 Food</span>
        <input
          type="number"
          inputMode="numeric"
          value={food}
          min="0"
          onChange={(e) => setFood(e.target.value)}
          onBlur={() => commit(food, exercise)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </label>

      <label className="day-input">
        <span className="day-input-label">🏃 Burned</span>
        <input
          type="number"
          inputMode="numeric"
          value={exercise}
          min="0"
          onChange={(e) => setExercise(e.target.value)}
          onBlur={() => commit(food, exercise)}
          onKeyDown={(e) => e.key === 'Enter' && e.currentTarget.blur()}
        />
      </label>

      <div className={`day-deficit ${isLoss ? 'good' : 'bad'}`}>
        {deficit > 0 ? '+' : ''}
        {Math.round(deficit).toLocaleString()}
        <span className="day-deficit-unit"> kcal</span>
      </div>
    </div>
  );
}

function clampNum(value, fallback) {
  const n = Number(value);
  if (!Number.isFinite(n) || n < 0) return fallback;
  return Math.round(n);
}
