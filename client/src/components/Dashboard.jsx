import { useEffect, useMemo, useState } from 'react';
import { api } from '../api.js';
import { buildMonth, MONTH_NAMES } from '../calc.js';
import StatsBar from './StatsBar.jsx';
import MonthCalendar from './MonthCalendar.jsx';
import GoalSummary from './GoalSummary.jsx';

export default function Dashboard({ user }) {
  const now = new Date();
  const [year, setYear] = useState(now.getFullYear());
  const [month, setMonth] = useState(now.getMonth()); // 0-indexed
  const [logs, setLogs] = useState({});
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  // Load all of the user's logs once; month math happens client-side.
  useEffect(() => {
    let alive = true;
    setLoading(true);
    api
      .getLogs(user.id)
      .then((data) => alive && setLogs(data))
      .catch((err) => alive && setError(err.message))
      .finally(() => alive && setLoading(false));
    return () => {
      alive = false;
    };
  }, [user.id]);

  const monthData = useMemo(
    () =>
      buildMonth({
        year,
        month,
        logs,
        maintenance: user.maintenance,
        units: user.units,
      }),
    [year, month, logs, user.maintenance, user.units]
  );

  // Optimistically update a day, then persist.
  async function updateDay(dateKey, next) {
    const prev = logs[dateKey];
    setLogs((l) => ({ ...l, [dateKey]: next }));
    try {
      await api.saveDay(user.id, dateKey, next);
    } catch (err) {
      setError(err.message);
      setLogs((l) => ({ ...l, [dateKey]: prev })); // rollback
    }
  }

  async function resetDay(dateKey) {
    const prev = logs[dateKey];
    setLogs((l) => {
      const copy = { ...l };
      delete copy[dateKey];
      return copy;
    });
    try {
      await api.resetDay(user.id, dateKey);
    } catch (err) {
      setError(err.message);
      setLogs((l) => ({ ...l, [dateKey]: prev }));
    }
  }

  function changeMonth(delta) {
    let m = month + delta;
    let y = year;
    if (m < 0) {
      m = 11;
      y -= 1;
    } else if (m > 11) {
      m = 0;
      y += 1;
    }
    setMonth(m);
    setYear(y);
  }

  function goToday() {
    setYear(now.getFullYear());
    setMonth(now.getMonth());
  }

  return (
    <div className="dashboard">
      <GoalSummary user={user} logs={logs} />

      <div className="month-bar">
        <button className="nav-btn" onClick={() => changeMonth(-1)} aria-label="Previous month">
          ‹
        </button>
        <h2 className="month-title">
          {MONTH_NAMES[month]} {year}
        </h2>
        <button className="nav-btn" onClick={() => changeMonth(1)} aria-label="Next month">
          ›
        </button>
        <button className="btn-ghost today-btn" onClick={goToday}>
          Today
        </button>
      </div>

      <StatsBar monthData={monthData} user={user} />

      {error && <div className="banner error">{error}</div>}

      {loading ? (
        <div className="centered">
          <div className="spinner" />
        </div>
      ) : (
        <MonthCalendar
          monthData={monthData}
          user={user}
          todayKey={ymdToday()}
          onUpdateDay={updateDay}
          onResetDay={resetDay}
        />
      )}
    </div>
  );
}

function ymdToday() {
  const d = new Date();
  const m = String(d.getMonth() + 1).padStart(2, '0');
  const day = String(d.getDate()).padStart(2, '0');
  return `${d.getFullYear()}-${m}-${day}`;
}
