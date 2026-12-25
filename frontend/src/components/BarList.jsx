/** Horizontal bars for rows like { name, value }. `stacked` puts the name above its bar. */
export default function BarList({ rows, format, nameWidth = 140, stacked = false }) {
  const highest = Math.max(...rows.map((row) => row.value), 0) || 1
  return (
    <ul className={stacked ? 'flex flex-col gap-[11px]' : ''}>
      {rows.map(({ name, value }, index) => {
        const label = <span className="truncate" title={name}>{name}</span>
        const amount = <span className="text-right font-medium tabular-nums">{format(value)}</span>
        const bar = (
          <span
            className={`${stacked ? 'h-2.5' : 'h-3.5'} block origin-left animate-grow rounded-r bg-bar transition-[width] duration-500`}
            style={{ width: `${(Math.max(value, 0) / highest) * 100}%`, animationDelay: `${Math.min(index, 10) * 50}ms` }}
          />
        )
        return stacked ? (
          <li key={index}>
            <div className="flex justify-between gap-3">{label}{amount}</div>
            {bar}
          </li>
        ) : (
          <li
            key={index}
            className="grid h-9 items-center gap-2.5"
            style={{ gridTemplateColumns: `${nameWidth}px minmax(0, 1fr) 72px` }}
          >
            {label}{bar}{amount}
          </li>
        )
      })}
    </ul>
  )
}
