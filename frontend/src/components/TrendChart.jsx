import { useState } from 'react'
import { formatTick, formatValue } from '../data/format.js'
import { useWidth } from '../hooks/useWidth.js'

const HEIGHT = 280
const SPACE = { top: 14, right: 18, bottom: 30, left: 52 }
const LABEL_WIDTH = 56

/**
 * A line over time, drawn as plain SVG so pages open fast.
 * Rows look like { name, value }. `format` is INR, USD or number.
 */
export default function TrendChart({ rows, name, format }) {
  const [box, width] = useWidth()
  const [active, setActive] = useState(null)

  const chartWidth = Math.max(width - SPACE.left - SPACE.right, 1)
  const chartHeight = HEIGHT - SPACE.top - SPACE.bottom
  const ticks = niceTicks(rows.map((row) => row.value))
  const [lowest, highest] = [ticks[0], ticks.at(-1)]
  const x = (index) => SPACE.left + (rows.length > 1 ? (index / (rows.length - 1)) * chartWidth : chartWidth / 2)
  const y = (value) => SPACE.top + (1 - (value - lowest) / (highest - lowest)) * chartHeight

  const line = rows.map((row, index) => `${index ? 'L' : 'M'}${x(index)},${y(row.value)}`).join('')
  const area = `${line}L${x(rows.length - 1)},${y(lowest)}L${x(0)},${y(lowest)}Z`
  const labelStep = Math.ceil(rows.length / Math.max(1, Math.floor(chartWidth / LABEL_WIDTH)))

  const pointAt = ({ currentTarget, clientX }) => {
    const position = (clientX - currentTarget.getBoundingClientRect().left - SPACE.left) / chartWidth
    setActive(Math.min(rows.length - 1, Math.max(0, Math.round(position * (rows.length - 1)))))
  }
  const point = rows[active]

  return (
    <div ref={box} className="relative" style={{ height: HEIGHT }}>
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          className="absolute"
          role="img"
          aria-label={`${name}: ${rows.map((row) => `${row.name} ${formatValue(row.value, format)}`).join(', ')}`}
          onPointerMove={pointAt}
          onPointerLeave={() => setActive(null)}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={SPACE.left} x2={width - SPACE.right} y1={y(tick)} y2={y(tick)} stroke="var(--line)" />
              <text x={SPACE.left - 10} y={y(tick) + 4} textAnchor="end" fontSize={13} fill="var(--ink2)">
                {formatTick(tick, format)}
              </text>
            </g>
          ))}
          {rows.map((row, index) => index % labelStep === 0 && (
            <text key={index} x={x(index)} y={HEIGHT - 8} textAnchor="middle" fontSize={13} fill="var(--ink2)">{row.name}</text>
          ))}
          <path d={area} fill="var(--c1)" fillOpacity={0.12} />
          <path d={line} fill="none" stroke="var(--c1)" strokeWidth={2.5} strokeLinejoin="round" />
          {point && <circle cx={x(active)} cy={y(point.value)} r={6} fill="var(--c1)" stroke="var(--s1)" strokeWidth={2} />}
        </svg>
      )}
      {point && (
        <div
          className="pointer-events-none absolute top-0 left-0 rounded-lg border border-line bg-card px-3 py-2 whitespace-nowrap"
          style={{ transform: `translate(${x(active)}px, ${y(point.value)}px) translate(${active > rows.length / 2 ? 'calc(-100% - 12px)' : '12px'}, -50%)` }}
        >
          <p className="text-quiet">{point.name}</p>
          <p className="font-medium">{name}: {formatValue(point.value, format)}</p>
        </div>
      )}
    </div>
  )
}

/** Round numbers for the axis, for example 0, 20, 40, 60. */
function niceTicks(values) {
  const lowest = Math.min(0, ...values)
  const highest = Math.max(0, ...values)
  const roughStep = (highest - lowest || 1) / 4
  const size = 10 ** Math.floor(Math.log10(roughStep))
  const step = [1, 2, 2.5, 5, 10].find((factor) => factor * size >= roughStep) * size
  const first = Math.floor(lowest / step)
  const last = Math.max(Math.ceil(highest / step), first + 1)
  return Array.from({ length: last - first + 1 }, (_, index) => Number(((first + index) * step).toPrecision(12)))
}
