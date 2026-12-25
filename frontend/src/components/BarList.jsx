/** Horizontal bars with a name on the left and a value on the right. */
export default function BarList({ rows, format, color = 'var(--c1)', nameWidth = 140 }) {
  const highest = Math.max(...rows.map((row) => row.value), 1)
  return (
    <ul>
      {rows.map(({ name, value }) => (
        <li
          key={name}
          className="grid h-9 items-center gap-2.5"
          style={{ gridTemplateColumns: `${nameWidth}px minmax(0, 1fr) 72px` }}
        >
          <span className="truncate" title={name}>{name}</span>
          <span
            className="h-[18px] rounded-r transition-[width] duration-500"
            style={{ width: `${(value / highest) * 100}%`, background: color }}
          />
          <strong className="text-right font-semibold tabular-nums">{format(value)}</strong>
        </li>
      ))}
    </ul>
  )
}
