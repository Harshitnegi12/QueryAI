import { formatCount } from '../data/format.js'

const HOURS_BETWEEN_NAMES = 6
const nameOf = (hour) => `${hour % 12 || 12} ${hour < 12 ? 'am' : 'pm'}`

/** 24 thin bars, one for each hour of the day. */
export default function HoursChart({ hours }) {
  const highest = Math.max(...hours)
  if (!highest) return null
  const busiest = hours.indexOf(highest)
  return (
    <section className="card">
      <h2>Activity by hour</h2>
      <p className="mt-1 mb-4 text-quiet">Busiest between {nameOf(busiest)} and {nameOf((busiest + 1) % 24)}, with {formatCount(highest)} actions.</p>
      <ul className="flex h-32 items-end gap-[3px]">
        {hours.map((count, hour) => (
          <li key={hour} className="flex h-full flex-1 flex-col justify-end" title={`${nameOf(hour)}: ${formatCount(count)}`}>
            <span className="sr-only">{nameOf(hour)}: {count}</span>
            <span className={`rounded-t-sm ${count ? 'bg-bar' : 'bg-line'} ${hour === busiest ? '' : 'opacity-60'}`} style={{ height: `max(2px, ${(count / highest) * 100}%)` }} />
          </li>
        ))}
      </ul>
      <div className="mt-1.5 grid grid-cols-4 text-[12.5px] text-quiet" aria-hidden="true">
        {[0, 1, 2, 3].map((part) => <span key={part}>{nameOf(part * HOURS_BETWEEN_NAMES)}</span>)}
      </div>
    </section>
  )
}
