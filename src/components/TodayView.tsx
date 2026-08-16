import { formatServings } from '../lib/nutrition'
import type { Goals, LogEntry, Nutrition } from '../lib/types'

interface Props {
  totals: Nutrition
  goals: Goals
  entries: LogEntry[]
  onUndo: (id: string) => void
}

function Ring({
  label,
  value,
  goal,
  unit,
  accent,
}: {
  label: string
  value: number
  goal: number
  unit: string
  accent: string
}) {
  const pct = goal > 0 ? Math.min(value / goal, 1) : 0
  const remaining = Math.max(goal - value, 0)
  const circumference = 2 * Math.PI * 52
  return (
    <div className="ring">
      <svg viewBox="0 0 120 120" role="img" aria-label={`${label}: ${value} of ${goal}${unit}`}>
        <circle cx="60" cy="60" r="52" className="ring-track" />
        <circle
          cx="60"
          cy="60"
          r="52"
          className="ring-fill"
          stroke={accent}
          strokeDasharray={circumference}
          strokeDashoffset={circumference * (1 - pct)}
        />
      </svg>
      <div className="ring-text">
        <strong>{Math.round(value)}</strong>
        <span className="muted small">
          / {goal}
          {unit}
        </span>
      </div>
      <div className="ring-label">
        {label}
        <div className="muted small">
          {remaining > 0 ? `${Math.round(remaining)}${unit} to go` : 'goal met'}
        </div>
      </div>
    </div>
  )
}

export function TodayView({ totals, goals, entries, onUndo }: Props) {
  return (
    <section className="panel">
      <header className="panel-head">
        <h2>Today</h2>
      </header>

      <div className="rings">
        <Ring label="Calories" value={totals.calories} goal={goals.calories} unit="" accent="#f97316" />
        <Ring label="Protein" value={totals.protein} goal={goals.protein} unit="g" accent="#22c55e" />
      </div>

      <div className="macro-strip">
        <span>Carbs {totals.carbs ?? 0}g</span>
        <span>Fat {totals.fat ?? 0}g</span>
        <span>Fiber {totals.fiber ?? 0}g</span>
        <span>Sugar {totals.sugar ?? 0}g</span>
        <span>Sodium {totals.sodium ?? 0}mg</span>
      </div>

      <h3 className="section-title">
        {entries.length === 0 ? 'Nothing logged yet' : `${entries.length} item${entries.length === 1 ? '' : 's'}`}
      </h3>

      <ul className="entries">
        {entries.map((entry) => (
          <li key={entry.id}>
            <div>
              <strong>{entry.productName}</strong>
              <div className="muted small">
                {formatServings(entry.servings)} serving{entry.servings === 1 ? '' : 's'} ·{' '}
                {entry.totals.calories} cal · {entry.totals.protein}g protein ·{' '}
                {new Date(entry.at).toLocaleTimeString([], { hour: 'numeric', minute: '2-digit' })}
              </div>
            </div>
            <button className="btn ghost small" onClick={() => onUndo(entry.id)} aria-label="Remove">
              Undo
            </button>
          </li>
        ))}
      </ul>
    </section>
  )
}
