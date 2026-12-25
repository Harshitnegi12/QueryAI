import Ring from './Ring.jsx'

/** A ring chart with its legend. Rows look like { name, value, color }. */
export default function DonutChart({ rows, label }) {
  return (
    <div className="flex flex-wrap items-center gap-7">
      <Ring rows={rows} label={label} />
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
