import { Cell, Pie, PieChart, ResponsiveContainer, Tooltip } from 'recharts'

/** A ring chart with its legend. Rows look like { name, value, color }. */
export default function DonutChart({ rows, label }) {
  return (
    <div className="flex flex-wrap items-center gap-7">
      <div className="size-[170px]" role="img" aria-label={label}>
        <ResponsiveContainer>
          <PieChart>
            <Pie data={rows} dataKey="value" nameKey="name" innerRadius="60%" outerRadius="100%" stroke="var(--s1)" strokeWidth={2}>
              {rows.map((row) => <Cell key={row.name} fill={row.color} />)}
            </Pie>
            <Tooltip />
          </PieChart>
        </ResponsiveContainer>
      </div>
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
