import { useState } from 'react'
import type { Goals, Nutrition } from '../lib/types'

interface Props {
  days: { date: string; totals: Nutrition; count: number }[]
  goals: Goals
  onUpdateGoals: (goals: Goals) => void
}

export function HistoryView({ days, goals, onUpdateGoals }: Props) {
  const [calories, setCalories] = useState(String(goals.calories))
  const [protein, setProtein] = useState(String(goals.protein))

  const saveGoals = (e: React.FormEvent) => {
    e.preventDefault()
    onUpdateGoals({
      calories: Math.max(0, Number(calories) || 0),
      protein: Math.max(0, Number(protein) || 0),
    })
  }

  return (
    <section className="panel">
      <header className="panel-head">
        <h2>Daily goals</h2>
      </header>

      <form className="field-row" onSubmit={saveGoals}>
        <label className="field">
          <span>Calories per day</span>
          <input type="number" min="0" value={calories} onChange={(e) => setCalories(e.target.value)} />
        </label>
        <label className="field">
          <span>Protein per day (g)</span>
          <input type="number" min="0" value={protein} onChange={(e) => setProtein(e.target.value)} />
        </label>
        <button className="btn primary" type="submit">
          Save goals
        </button>
      </form>

      <h3 className="section-title">History</h3>
      {days.length === 0 && <p className="muted">No days logged yet.</p>}
      <ul className="entries">
        {days.map((day) => (
          <li key={day.date}>
            <div>
              <strong>
                {new Date(`${day.date}T00:00:00`).toLocaleDateString([], {
                  weekday: 'short',
                  month: 'short',
                  day: 'numeric',
                })}
              </strong>
              <div className="muted small">
                {day.totals.calories} cal · {day.totals.protein}g protein · {day.count} item
                {day.count === 1 ? '' : 's'}
              </div>
            </div>
            <div className="day-bars">
              <div className="mini-bar">
                <div
                  className="mini-fill cal"
                  style={{ width: `${Math.min(100, (day.totals.calories / (goals.calories || 1)) * 100)}%` }}
                />
              </div>
              <div className="mini-bar">
                <div
                  className="mini-fill pro"
                  style={{ width: `${Math.min(100, (day.totals.protein / (goals.protein || 1)) * 100)}%` }}
                />
              </div>
            </div>
          </li>
        ))}
      </ul>
    </section>
  )
}
