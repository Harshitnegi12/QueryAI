import { Area, AreaChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'

const AXIS = { fill: 'var(--ink2)', fontSize: 13 }

/** A line over time. Rows look like { name, value }. */
export default function TrendChart({ rows, name, format, isMoney = false }) {
  return (
    <ResponsiveContainer width="100%" height={280}>
      <AreaChart data={rows} margin={{ top: 12, right: 16, bottom: 0, left: 0 }}>
        <CartesianGrid vertical={false} stroke="var(--line)" />
        <XAxis dataKey="name" tick={AXIS} tickLine={false} axisLine={false} tickMargin={8} />
        <YAxis tick={AXIS} tickLine={false} axisLine={false} width={48} tickFormatter={(value) => `${isMoney ? '$' : ''}${value}`} />
        <Tooltip
          formatter={(value) => [format(value), name]}
          contentStyle={{ background: 'var(--s1)', border: '1px solid var(--line)', borderRadius: 8 }}
          itemStyle={{ color: 'var(--ink)' }}
        />
        <Area
          type="linear"
          dataKey="value"
          stroke="var(--c1)"
          strokeWidth={2.5}
          fill="var(--c1)"
          fillOpacity={0.12}
          activeDot={{ r: 6, stroke: 'var(--s1)', strokeWidth: 2 }}
        />
      </AreaChart>
    </ResponsiveContainer>
  )
}
