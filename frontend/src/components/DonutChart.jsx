const RADIUS = 40
const ROUND = 2 * Math.PI * RADIUS

/** A ring chart with its legend. Rows look like { name, value, color }. */
export default function DonutChart({ rows, label }) {
  const total = rows.reduce((sum, row) => sum + row.value, 0) || 1
  const lengths = rows.map((row) => (row.value / total) * ROUND)
  const startOf = (index) => lengths.slice(0, index).reduce((sum, length) => sum + length, 0)
  const gap = rows.filter((row) => row.value > 0).length > 1 ? 1 : 0

  return (
    <div className="flex flex-wrap items-center gap-7">
      <svg viewBox="0 0 100 100" className="size-[170px] -rotate-90" role="img" aria-label={label}>
        {rows.map((row, index) => row.value > 0 && (
          <circle
            key={row.name}
            cx={50}
            cy={50}
            r={RADIUS}
            fill="none"
            stroke={row.color}
            strokeWidth={18}
            strokeDasharray={`${Math.max(lengths[index] - gap, 0.5)} ${ROUND}`}
            strokeDashoffset={-startOf(index)}
          >
            <title>{`${row.name}: ${row.value}`}</title>
          </circle>
        ))}
      </svg>
      <ul className="flex flex-col gap-2.5">
        {rows.map((row) => (
          <li key={row.name} className="flex items-center gap-2.5">
            <span className="size-3.5 rounded" style={{ background: row.color }} aria-hidden="true" />
            {row.name}
            <strong className="font-semibold">{row.value}</strong>
          </li>
        ))}
      </ul>
    </div>
  )
}
