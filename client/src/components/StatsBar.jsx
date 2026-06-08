import { weightUnit, kcalToWeight } from '../calc.js';

// Headline metrics for the selected month.
export default function StatsBar({ monthData, user }) {
  const { totalDeficit, weightChange, loggedCount, days } = monthData;
  const wUnit = weightUnit(user.units);

  const avgDeficit = days.length ? Math.round(totalDeficit / days.length) : 0;
  const isLoss = totalDeficit >= 0;

  return (
    <div className="stats-bar">
      <Stat
        big
        accent={isLoss ? 'good' : 'bad'}
        label={isLoss ? 'Projected weight loss' : 'Projected weight gain'}
        value={`${formatWeight(Math.abs(weightChange))} ${wUnit}`}
        sub="this month"
      />
      <Stat
        accent={isLoss ? 'good' : 'bad'}
        label="Total calorie deficit"
        value={formatKcal(totalDeficit)}
        sub="kcal this month"
      />
      <Stat
        label="Average daily deficit"
        value={formatKcal(avgDeficit)}
        sub={`target ${user.requiredDailyDeficit.toLocaleString()} / day`}
      />
      <Stat
        label="Days logged"
        value={`${loggedCount}`}
        sub={`of ${days.length} days`}
      />
    </div>
  );
}

function Stat({ label, value, sub, big, accent }) {
  return (
    <div className={`stat ${big ? 'stat-big' : ''} ${accent ? `accent-${accent}` : ''}`}>
      <div className="stat-value">{value}</div>
      <div className="stat-label">{label}</div>
      {sub && <div className="stat-sub">{sub}</div>}
    </div>
  );
}

function formatWeight(w) {
  return (Math.round(w * 100) / 100).toLocaleString(undefined, {
    minimumFractionDigits: 2,
    maximumFractionDigits: 2,
  });
}

function formatKcal(n) {
  const sign = n > 0 ? '+' : '';
  return `${sign}${Math.round(n).toLocaleString()}`;
}
