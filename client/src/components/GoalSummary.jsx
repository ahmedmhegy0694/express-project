import {
  kgToDisplay,
  weightUnit,
  kcalToWeight,
  dayDeficit,
  resolveDay,
  KCAL_PER_KG,
  KCAL_PER_LB,
} from '../calc.js';

// Overview of the user's plan plus a live projection based on logged days.
export default function GoalSummary({ user, logs }) {
  const wUnit = weightUnit(user.units);
  const current = kgToDisplay(user.weightKg, user.units);
  const goal = kgToDisplay(user.goalWeightKg, user.units);
  const toLose = current - goal;

  // Sum the deficit across every day the user has actually logged, then turn
  // that into a real-weight loss and a percentage of the goal.
  let loggedDeficit = 0;
  for (const key of Object.keys(logs)) {
    loggedDeficit += dayDeficit(resolveDay(logs, key, user.maintenance), user.maintenance);
  }
  const lostSoFar = kcalToWeight(loggedDeficit, user.units);
  const progressPct = toLose > 0 ? Math.max(0, Math.min(100, (lostSoFar / toLose) * 100)) : 0;

  // Average daily deficit so far → projected days to reach the goal.
  const loggedDays = Object.keys(logs).length;
  const avgDeficit = loggedDays ? loggedDeficit / loggedDays : 0;
  const kcalPerUnit = user.units === 'imperial' ? KCAL_PER_LB : KCAL_PER_KG;
  const remaining = Math.max(0, toLose - lostSoFar);
  const projectedDate =
    avgDeficit > 0
      ? addDays(new Date(), Math.ceil((remaining * kcalPerUnit) / avgDeficit))
      : null;

  return (
    <div className="card goal-summary">
      <div className="goal-top">
        <div className="goal-weights">
          <div className="weight-block">
            <span className="weight-num">{fmt(current)}</span>
            <span className="weight-unit">{wUnit}</span>
            <span className="weight-cap">Current</span>
          </div>
          <div className="goal-arrow">→</div>
          <div className="weight-block">
            <span className="weight-num">{fmt(goal)}</span>
            <span className="weight-unit">{wUnit}</span>
            <span className="weight-cap">Goal</span>
          </div>
          <div className="weight-block muted-block">
            <span className="weight-num">{fmt(toLose)}</span>
            <span className="weight-unit">{wUnit}</span>
            <span className="weight-cap">To lose</span>
          </div>
        </div>

        <div className="goal-facts">
          <Fact label="BMR" value={`${user.bmr.toLocaleString()} kcal`} />
          <Fact label="Maintenance" value={`${user.maintenance.toLocaleString()} kcal`} />
          <Fact
            label="Target daily deficit"
            value={`${user.requiredDailyDeficit.toLocaleString()} kcal`}
          />
          <Fact label="Plan length" value={`${user.durationDays} days`} />
        </div>
      </div>

      <div className="progress-wrap">
        <div className="progress-head">
          <span>
            <strong>{fmt(Math.max(0, lostSoFar))}</strong> {wUnit} lost so far
          </span>
          <span className="muted">
            {progressPct.toFixed(0)}% of goal
            {projectedDate && (
              <> · on pace for {projectedDate.toLocaleDateString()}</>
            )}
          </span>
        </div>
        <div className="progress-track">
          <div className="progress-fill" style={{ width: `${progressPct}%` }} />
        </div>
      </div>
    </div>
  );
}

function Fact({ label, value }) {
  return (
    <div className="fact">
      <span className="fact-value">{value}</span>
      <span className="fact-label">{label}</span>
    </div>
  );
}

function fmt(n) {
  return (Math.round(n * 10) / 10).toLocaleString();
}

function addDays(date, days) {
  const d = new Date(date);
  d.setDate(d.getDate() + days);
  return d;
}
