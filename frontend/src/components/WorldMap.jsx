import { formatMoney } from '../data/format.js'
import worldMap from '../data/worldMap.json'

const STRENGTHS = [22, 40, 58, 78, 100]
const colour = (step) => `color-mix(in oklab, var(--c1) ${STRENGTHS[step]}%, var(--s2))`

/** More revenue gives a stronger colour. Square roots keep small countries apart. */
function shade(revenue, highest) {
  return colour(Math.min(4, Math.floor(Math.sqrt(revenue / highest) * STRENGTHS.length)))
}

const LAND = <path d={worldMap.land} fill="var(--s2)" />

/** Countries can be picked when `onSelect` is given. */
export default function WorldMap({ countries, selected, onSelect }) {
  const highest = Math.max(...countries.map((row) => row.revenue), 1)
  const pickable = (country) =>
    onSelect && {
      tabIndex: 0,
      role: 'button',
      'aria-pressed': country === selected,
      className: 'cursor-pointer',
      onMouseEnter: () => onSelect(country),
      onFocus: () => onSelect(country),
      onClick: () => onSelect(country),
    }

  return (
    <svg viewBox="0 0 720 330" className="block w-full" role={onSelect ? 'group' : 'img'} aria-label="World map shaded by revenue">
      {LAND}
      {countries.map(({ country, revenue }) => (
        <path
          key={country}
          d={worldMap.countries[country]}
          fill={shade(revenue, highest)}
          stroke={country === selected ? 'var(--ink)' : 'var(--s1)'}
          strokeWidth={country === selected ? 1.4 : 0.6}
          aria-label={`${country}, ${formatMoney(revenue)}`}
          {...pickable(country)}
        >
          <title>{`${country}: ${formatMoney(revenue)}`}</title>
        </path>
      ))}
    </svg>
  )
}

export function MapKey() {
  return (
    <div className="mt-2.5 flex items-center gap-2 text-[13px] text-quiet">
      Less
      {STRENGTHS.map((strength, step) => (
        <span key={strength} className="h-3 w-[34px] rounded-[3px]" style={{ background: colour(step) }} />
      ))}
      More revenue
    </div>
  )
}
