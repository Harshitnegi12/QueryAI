import { formatMoney } from '../data/format.js'
import worldMap from '../data/worldMap.json'

const STRENGTHS = [22, 40, 58, 78, 100]

/** More revenue gives a stronger colour, in five steps. */
function shade(revenue, highest) {
  const step = Math.min(4, Math.floor((revenue / highest) * STRENGTHS.length))
  return `color-mix(in oklab, var(--c1) ${STRENGTHS[step]}%, var(--s2))`
}

export default function WorldMap({ countries }) {
  const highest = Math.max(...countries.map((row) => row.revenue), 1)
  return (
    <svg viewBox="0 0 720 330" className="block w-full" role="img" aria-label="World map shaded by revenue">
      <path d={worldMap.land} fill="var(--s2)" />
      {countries.map(({ country, revenue }) => (
        <path key={country} d={worldMap.countries[country]} fill={shade(revenue, highest)} stroke="var(--s1)" strokeWidth="0.6">
          <title>{`${country}: ${formatMoney(revenue)}`}</title>
        </path>
      ))}
    </svg>
  )
}
