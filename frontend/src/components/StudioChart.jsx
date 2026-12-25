import {
  Area, AreaChart, Bar, BarChart, CartesianGrid, Cell, LabelList, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis,
} from 'recharts'
import { formatShort, formatValue } from '../data/format.js'

const TEXT = { fill: 'var(--ink2)', fontSize: 13 }
const TOOLTIP = { background: 'var(--s1)', border: '1px solid var(--line)', borderRadius: 8 }
const PIE_COLOURS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)']
const HEIGHT = 380

/** The chart on the "Make a chart" page. Rows look like { name, value }. */
export default function StudioChart({ type, rows, measure, format: kind, color }) {
  const format = (value) => formatValue(value, kind)
  const tooltip = (
    <Tooltip
      formatter={(value) => [format(value), measure]}
      contentStyle={TOOLTIP}
      itemStyle={{ color: 'var(--ink)' }}
      cursor={{ fill: 'var(--s2)', opacity: 0.5 }}
    />
  )
  // Many names only fit side by side when they are slanted.
  const slant = rows.length > 6 && type === 'bar' ? { angle: -35, textAnchor: 'end', interval: 0, height: 76 } : {}
  const axes = [
    <CartesianGrid key="grid" vertical={false} stroke="var(--line)" />,
    <XAxis key="x" dataKey="name" tick={TEXT} tickLine={false} axisLine={{ stroke: 'var(--line)' }} tickFormatter={(name) => shorten(name)} {...slant} />,
    <YAxis key="y" tick={TEXT} tickLine={false} axisLine={false} width={64} tickFormatter={(value) => formatShort(value, kind)} />,
  ]
  const margin = { top: 24, right: 20, bottom: 8, left: 0 }

  if (type === 'pie') {
    return (
      <ResponsiveContainer width="100%" height={HEIGHT}>
        <PieChart>
          <Pie
            data={groupSmallParts(rows)}
            dataKey="value"
            nameKey="name"
            outerRadius="72%"
            stroke="var(--s1)"
            strokeWidth={2}
            isAnimationActive={false}
            label={({ name, percent }) => `${shorten(name, 22)} ${Math.round(percent * 100)}%`}
          >
            {groupSmallParts(rows).map((row, index) => <Cell key={row.name} fill={PIE_COLOURS[index] ?? 'var(--ink2)'} />)}
          </Pie>
          {tooltip}
        </PieChart>
      </ResponsiveContainer>
    )
  }

  if (type === 'line') {
    return (
      <ResponsiveContainer width="100%" height={HEIGHT}>
        <AreaChart data={rows} margin={margin}>
          {axes}
          {tooltip}
          <Area dataKey="value" type="linear" stroke={color} strokeWidth={2.5} fill={color} fillOpacity={0.12} isAnimationActive={false} />
        </AreaChart>
      </ResponsiveContainer>
    )
  }

  return (
    <ResponsiveContainer width="100%" height={HEIGHT}>
      <BarChart data={rows} margin={margin}>
        {axes}
        {tooltip}
        <Bar dataKey="value" fill={color} radius={[4, 4, 0, 0]} maxBarSize={48} isAnimationActive={false}>
          {rows.length <= 8 && <LabelList dataKey="value" position="top" formatter={format} fill="var(--ink)" fontSize={13} />}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  )
}

const shorten = (name, length = 14) => (String(name).length > length ? `${String(name).slice(0, length - 1)}…` : name)

/** Four slices are easy to read. The rest become one slice. */
function groupSmallParts(rows) {
  const sorted = rows.filter((row) => row.value > 0).sort((a, b) => b.value - a.value)
  if (sorted.length <= 5) return sorted
  const rest = sorted.slice(4).reduce((sum, row) => sum + row.value, 0)
  return [...sorted.slice(0, 4), { name: 'Others', value: rest }]
}
