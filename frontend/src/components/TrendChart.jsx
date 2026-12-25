import { useState } from 'react'
import { formatShort, formatValue } from '../data/format.js'
import { useWidth } from '../hooks/useWidth.js'

const HEIGHT = 280
const SPACE = { top: 14, right: 18, bottom: 34, left: 58 }
const LABEL_WIDTH = 52
/** Narrower than this, twelve months show one letter each. */
const NARROW = 520

/**
 * A line over time, drawn as plain SVG so pages open fast. Rows look like { name, value }.
 * `format` is INR, USD or number. `previous` adds a dashed line, as { name, values }.
 * With `onPick` a point can be clicked, and `picked` is the position of the chosen one.
 */
export default function TrendChart({ rows, name, format, previous, picked, onPick }) {
  const [box, width] = useWidth()
  const [active, setActive] = useState(null)

  const chartWidth = Math.max(width - SPACE.left - SPACE.right, 1)
  const chartHeight = HEIGHT - SPACE.top - SPACE.bottom
  const values = rows.map((row) => row.value)
  const ticks = niceTicks([...values, ...(previous?.values ?? [])])
  const [lowest, highest] = [ticks[0], ticks.at(-1)]
  const x = (index) => SPACE.left + (rows.length > 1 ? (index / (rows.length - 1)) * chartWidth : chartWidth / 2)
  const y = (value) => SPACE.top + (1 - (value - lowest) / (highest - lowest)) * chartHeight
  const drawLine = (points) => points.map((value, index) => `${index ? 'L' : 'M'}${x(index)},${y(value)}`).join('')

  const line = drawLine(values)
  const area = `${line}L${x(rows.length - 1)},${y(lowest)}L${x(0)},${y(lowest)}Z`
  const isShort = Boolean(onPick) && width < NARROW
  const labelStep = isShort ? 1 : Math.ceil(rows.length / Math.max(1, Math.floor(chartWidth / LABEL_WIDTH)))

  const pointAt = ({ currentTarget, clientX }) => {
    const position = (clientX - currentTarget.getBoundingClientRect().left - SPACE.left) / chartWidth
    setActive(Math.min(rows.length - 1, Math.max(0, Math.round(position * (rows.length - 1)))))
  }
  const point = rows[active]
  const dot = point ? active : picked

  return (
    <div ref={box} className="relative" style={{ height: HEIGHT }}>
      {width > 0 && (
        <svg
          width={width}
          height={HEIGHT}
          className={`absolute ${onPick ? 'cursor-pointer' : ''}`}
          role="img"
          aria-label={`${name}: ${rows.map((row) => `${row.name} ${formatValue(row.value, format)}`).join(', ')}`}
          onPointerMove={pointAt}
          onPointerLeave={() => setActive(null)}
          onClick={() => active !== null && onPick?.(active)}
        >
          {ticks.map((tick) => (
            <g key={tick}>
              <line x1={SPACE.left} x2={width - SPACE.right} y1={y(tick)} y2={y(tick)} stroke="var(--line)" />
              <text x={SPACE.left - 10} y={y(tick) + 4} textAnchor="end" fontSize={13} fill="var(--ink2)">
                {formatShort(tick, format)}
              </text>
            </g>
          ))}
          {!onPick && rows.map((row, index) => index % labelStep === 0 && (
            <text key={index} x={x(index)} y={HEIGHT - 8} textAnchor="middle" fontSize={13} fill="var(--ink2)">{row.name}</text>
          ))}
          <path d={area} fill="var(--c1)" fillOpacity={0.12} />
          {previous && <path d={drawLine(previous.values)} fill="none" stroke="var(--ink2)" strokeWidth={1.6} strokeDasharray="5 4" />}
          <path d={line} fill="none" stroke="var(--c1)" strokeWidth={2.5} strokeLinejoin="round" />
          {rows[dot] && <circle cx={x(dot)} cy={y(rows[dot].value)} r={6} fill="var(--c1)" stroke="var(--s1)" strokeWidth={2} />}
        </svg>
      )}
      {onPick && width > 0 && rows.map((row, index) => (
        <button
          key={row.name}
          type="button"
          aria-pressed={index === picked}
          aria-label={row.name}
          className={`absolute bottom-0 -translate-x-1/2 rounded-md px-1 py-1 text-[13px] ${index === picked ? 'role-1 bg-tint font-semibold text-role' : 'text-quiet hover:bg-raised'}`}
          style={{ left: x(index) }}
          onClick={() => onPick(index)}
        >
          {isShort ? row.name.at(0) : row.name}
        </button>
      ))}
      {point && (
        <div
          className="pointer-events-none absolute top-0 left-0 z-10 rounded-lg bg-ink px-3 py-1.5 whitespace-nowrap text-ground"
          style={{ transform: `translate(${x(active)}px, ${y(point.value)}px) translate(${active > rows.length / 2 ? 'calc(-100% - 12px)' : '12px'}, -50%)` }}
        >
          <p className="text-[13px]">{point.name}</p>
          <p className="font-semibold tabular-nums">{formatValue(point.value, format)}</p>
          {previous && <p className="text-[13px] tabular-nums">{previous.name}: {formatValue(previous.values[active], format)}</p>}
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
