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
 * `isSoft` draws a rounded line with a dot on every point, and a bubble on the best one.
 * With `onPick` a point can be clicked, and `picked` is the position of the chosen one.
 */
export default function TrendChart({ rows, name, format, previous, picked, onPick, isSoft = false }) {
  const [box, width] = useWidth()
  const [active, setActive] = useState(null)

  const chartWidth = Math.max(width - SPACE.left - SPACE.right, 1)
  const chartHeight = HEIGHT - SPACE.top - SPACE.bottom
  const values = rows.map((row) => row.value)
  const ticks = niceTicks([...values, ...(previous?.values ?? [])])
  const [lowest, highest] = [ticks[0], ticks.at(-1)]
  const x = (index) => SPACE.left + (rows.length > 1 ? (index / (rows.length - 1)) * chartWidth : chartWidth / 2)
  const y = (value) => SPACE.top + (1 - (value - lowest) / (highest - lowest)) * chartHeight
  const drawLine = (points) => (isSoft ? softPath : straightPath)(points.map((value, index) => [x(index), y(value)]))

  const line = drawLine(values)
  const area = `${line}L${x(rows.length - 1)},${y(lowest)}L${x(0)},${y(lowest)}Z`
  const isShort = Boolean(onPick) && width < NARROW
  const labelStep = isShort ? 1 : Math.ceil(rows.length / Math.max(1, Math.floor(chartWidth / LABEL_WIDTH)))

  const pointAt = ({ currentTarget, clientX }) => {
    const position = (clientX - currentTarget.getBoundingClientRect().left - SPACE.left) / chartWidth
    setActive(Math.min(rows.length - 1, Math.max(0, Math.round(position * (rows.length - 1)))))
  }
  const best = isSoft ? values.indexOf(Math.max(...values)) : undefined
  const dot = active ?? picked ?? best
  const shown = isSoft ? dot : active
  const point = rows[shown]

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
          {isSoft && <SoftShade />}
          <path d={area} fill={isSoft ? 'url(#soft-shade)' : 'var(--c1)'} fillOpacity={isSoft ? 1 : 0.12} />
          {previous && <path d={drawLine(previous.values)} fill="none" stroke="var(--ink2)" strokeWidth={1.6} strokeDasharray="5 4" />}
          <path d={line} fill="none" stroke="var(--c1)" strokeWidth={2.5} strokeLinejoin="round" />
          {isSoft && rows.map((row, index) => <circle key={index} cx={x(index)} cy={y(row.value)} r={4.5} fill="var(--c1)" />)}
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
      {point && width > 0 && (
        <div
          className={`pointer-events-none absolute top-0 left-0 z-10 rounded-lg px-3 py-1.5 whitespace-nowrap ${isSoft ? 'border border-line bg-card shadow-lg' : 'bg-ink text-ground'}`}
          style={{ transform: `translate(${x(shown)}px, ${y(point.value)}px) translate(${shown > rows.length / 2 ? 'calc(-100% - 12px)' : '12px'}, -50%)` }}
        >
          <p className="text-[13px]">{point.name}</p>
          <p className="font-semibold tabular-nums">{formatValue(point.value, format)}</p>
          {previous && <p className="text-[13px] tabular-nums">{previous.name}: {formatValue(previous.values[shown], format)}</p>}
        </div>
      )}
    </div>
  )
}

const straightPath = (points) => points.map(([x, y], index) => `${index ? 'L' : 'M'}${x},${y}`).join('')

/** A curve through all points that never goes above or below its neighbours. */
function softPath(points) {
  if (points.length < 3) return straightPath(points)
  const slopes = points.slice(1).map(([x, y], index) => (y - points[index][1]) / (x - points[index][0]))
  const bends = points.map((_, index) => {
    const [before, after] = [slopes[index - 1] ?? slopes[index], slopes[index] ?? slopes[index - 1]]
    return before * after <= 0 ? 0 : (2 * before * after) / (before + after)
  })
  return points.slice(1).reduce((path, [x, y], index) => {
    const [lastX, lastY] = points[index]
    const third = (x - lastX) / 3
    return `${path}C${lastX + third},${lastY + bends[index] * third} ${x - third},${y - bends[index + 1] * third} ${x},${y}`
  }, `M${points[0]}`)
}

/** The colour below a soft line, fading towards the axis. */
function SoftShade() {
  return (
    <defs>
      <linearGradient id="soft-shade" x1="0" y1="0" x2="0" y2="1">
        <stop offset="0" stopColor="var(--c1)" stopOpacity={0.45} />
        <stop offset="1" stopColor="var(--c1)" stopOpacity={0.05} />
      </linearGradient>
    </defs>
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
