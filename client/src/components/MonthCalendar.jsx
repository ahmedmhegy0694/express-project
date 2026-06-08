import DayCell from './DayCell.jsx';
import { weightUnit } from '../calc.js';

const WEEKDAYS = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

// Renders the month as week rows. Each row is 7 day cells plus a weekly
// deficit/weight summary on the right.
export default function MonthCalendar({ monthData, user, todayKey, onUpdateDay, onResetDay }) {
  const wUnit = weightUnit(user.units);

  return (
    <div className="calendar">
      <div className="calendar-grid header-row">
        {WEEKDAYS.map((d) => (
          <div key={d} className="weekday">
            {d}
          </div>
        ))}
        <div className="weekday week-summary-head">Week</div>
      </div>

      {monthData.weeks.map((week, wi) => {
        const lead = week.days[0].weekday; // empty cells before first day
        const cells = [];
        for (let i = 0; i < lead; i++) {
          cells.push(<div key={`b-${i}`} className="day-cell empty" />);
        }
        for (const day of week.days) {
          cells.push(
            <DayCell
              key={day.key}
              day={day}
              maintenance={user.maintenance}
              isToday={day.key === todayKey}
              onUpdateDay={onUpdateDay}
              onResetDay={onResetDay}
            />
          );
        }
        const trail = 7 - lead - week.days.length;
        for (let i = 0; i < trail; i++) {
          cells.push(<div key={`t-${i}`} className="day-cell empty" />);
        }

        const isLoss = week.deficit >= 0;
        cells.push(
          <div key="summary" className={`week-summary ${isLoss ? 'good' : 'bad'}`}>
            <div className="week-summary-label">Weekly deficit</div>
            <div className="week-summary-deficit">
              {week.deficit > 0 ? '+' : ''}
              {Math.round(week.deficit).toLocaleString()}
            </div>
            <div className="week-summary-weight">
              {isLoss ? '−' : '+'}
              {Math.abs(week.weightChange).toFixed(2)} {wUnit}
            </div>
          </div>
        );

        return (
          <div key={wi} className="calendar-grid week-row">
            {cells}
          </div>
        );
      })}
    </div>
  );
}
