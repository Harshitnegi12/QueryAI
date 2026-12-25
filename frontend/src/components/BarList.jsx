import { percentOf } from '../data/sales.js'

/**
 * Horizontal bars for rows like { name, value }. With `onPick` each row is a button:
 * the picked one stays strong and the others turn pale. Pointing at a row shows its share.
 */
export default function BarList({ rows, format, nameWidth = '38%', picked, onPick }) {
  const highest = Math.max(...rows.map((row) => row.value), 0) || 1
  const total = rows.reduce((sum, row) => sum + row.value, 0)
  const columns = { gridTemplateColumns: `minmax(76px, ${nameWidth}) minmax(0, 1fr) minmax(64px, auto)` }

  return (
    <ul>
      {rows.map(({ name, value }, index) => {
        const isPale = picked !== undefined && picked !== name
        const parts = (
          <>
            <span className="truncate" title={name}>{name}</span>
            <span
              className={`h-3.5 origin-left animate-grow rounded-r bg-bar transition-[width,opacity] duration-500 ${isPale ? 'opacity-30' : ''}`}
              style={{ width: `${(Math.max(value, 0) / highest) * 100}%`, animationDelay: `${Math.min(index, 10) * 40}ms` }}
            />
          </>
        )
        if (!onPick) {
          return (
            <li key={name} className="grid h-9 items-center gap-2.5" style={columns}>
              {parts}
              <span className="text-right font-medium tabular-nums">{format(value)}</span>
            </li>
          )
        }
        return (
          <li key={name}>
            <button type="button" className="bar-row group" style={columns} aria-pressed={picked === name} onClick={() => onPick(name)}>
              {parts}
              <span className="text-right font-medium tabular-nums group-hover:hidden">{format(value)}</span>
              <span className="hidden text-right font-medium tabular-nums group-hover:inline" aria-hidden="true">
                {percentOf(value, total).toFixed(0)}%
              </span>
            </button>
          </li>
        )
      })}
    </ul>
  )
}
