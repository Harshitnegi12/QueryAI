import { HEAT, heatColour } from '../../data/heat.js'
import worldMap from '../../data/worldMap.json'

/** Countries coloured by sales. Clicking one picks it. */
export default function WorldMap({ places, values, highest, format, picked, onPick }) {
  return (
    <svg viewBox="0 0 720 330" className="block w-full rounded-lg" style={{ background: 'var(--sea)' }} role="group" aria-label="World map of sales by country">
      <path d={worldMap.land} fill="var(--land)" stroke="var(--border)" strokeWidth={0.3} />
      {places.map(({ name }) => {
        const value = values[name] ?? 0
        return (
          <path
            key={name}
            d={worldMap.countries[name]}
            role="button"
            tabIndex={0}
            aria-pressed={name === picked}
            aria-label={`${name}, ${format(value)}`}
            className="cursor-pointer transition-[fill] hover:stroke-ink"
            fill={value ? heatColour(value, highest) : HEAT[0]}
            fillOpacity={value ? 1 : 0.25}
            stroke={name === picked ? 'var(--ink)' : 'var(--s1)'}
            strokeWidth={name === picked ? 1.6 : 0.5}
            onClick={() => onPick(name)}
            onKeyDown={(event) => event.key === 'Enter' && onPick(name)}
          >
            <title>{`${name}: ${format(value)}`}</title>
          </path>
        )
      })}
    </svg>
  )
}
