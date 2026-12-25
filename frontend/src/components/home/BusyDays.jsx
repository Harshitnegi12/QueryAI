import { useState } from 'react'
import { formatCount, MONTHS } from '../../data/format.js'
import { useDataset } from '../../stores/datasetStore.js'
import { useHome } from '../../stores/homeStore.js'
import CardTitle from '../CardTitle.jsx'

/** Weekday numbers as SQLite gives them: 0 is Sunday. */
const DAYS = [[1, 'Monday'], [2, 'Tuesday'], [3, 'Wednesday'], [4, 'Thursday'], [5, 'Friday'], [6, 'Saturday'], [0, 'Sunday']]

/** One square for each weekday and month. A stronger colour means more orders. */
export default function BusyDays({ rows }) {
  const { filters, toggle } = useHome()
  const { words } = useDataset()
  const [pointed, setPointed] = useState('')
  const highest = Math.max(...rows.map((row) => row.orders), 1)
  const ordersOn = (weekday, month) => rows.find((row) => row.weekday === weekday && row.month === month)?.orders ?? 0
  const busiest = rows.reduce((top, row) => (row.orders > top.orders ? row : top), rows[0])

  return (
    <section className="card">
      <div className="mb-3.5 flex flex-wrap items-center justify-between gap-x-3">
        <CardTitle icon="calendar">Busy days</CardTitle>
        <span className="text-[13px] text-quiet">{pointed || 'Point at a square to read it'}</span>
      </div>
      <p className="sr-only">
        Busiest: {DAYS.find(([number]) => number === busiest?.weekday)?.[1]} in {MONTHS[busiest?.month - 1]}, {busiest?.orders} {words.order[1]}
      </p>
      <div
        aria-hidden="true"
        className="grid grid-cols-[36px_repeat(12,minmax(0,1fr))] items-center gap-[3px] text-[13px] text-quiet"
        onMouseLeave={() => setPointed('')}
      >
        {DAYS.flatMap(([weekday, day]) => [
          <span key={day}>{day.slice(0, 3)}</span>,
          ...MONTHS.map((name, index) => {
            const orders = ordersOn(weekday, index + 1)
            return (
              <button
                key={`${day} ${name}`}
                type="button"
                tabIndex={-1}
                className="h-[26px] rounded hover:outline-2 hover:outline-ink"
                style={{ background: orders ? `color-mix(in oklab, var(--c1) ${12 + (orders / highest) * 88}%, var(--s1))` : 'var(--s2)' }}
                onMouseEnter={() => setPointed(`${day}, ${name}: ${formatCount(orders)} ${words.order[orders === 1 ? 0 : 1]}`)}
                onClick={() => filters.year && toggle('month', index + 1)}
              />
            )
          }),
        ])}
        <span />
        {MONTHS.map((name) => <span key={name} className="text-center">{name[0]}</span>)}
      </div>
    </section>
  )
}
