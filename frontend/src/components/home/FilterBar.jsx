import { MONTHS } from '../../data/format.js'
import { useDataset } from '../../stores/datasetStore.js'
import { useHome } from '../../stores/homeStore.js'
import CardTitle from '../CardTitle.jsx'
import Icon from '../Icon.jsx'
import Segments from '../Segments.jsx'

const PICKABLE = ['month', 'category', 'place', 'product']

/** The picked filters, each with a cross, and the year. */
export default function FilterBar() {
  const { filters, toggle, setYear, clear } = useHome()
  const { years } = useDataset()
  const picked = PICKABLE.filter((name) => filters[name])

  return (
    <div className="flex flex-wrap items-center justify-between gap-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="overview-title mr-1.5"><CardTitle icon="chart">Sales overview</CardTitle></div>
        {picked.map((name) => {
          const text = name === 'month' ? MONTHS[filters.month - 1] : filters[name]
          return (
            <button key={name} type="button" className="chip inline-flex animate-page items-center gap-2" aria-pressed="true" aria-label={`Remove ${text}`} onClick={() => toggle(name, filters[name])}>
              {text}
              <Icon name="close" size={14} />
            </button>
          )
        })}
        {picked.length > 0 && <button type="button" className="btn-link px-1" onClick={clear}>Clear all</button>}
      </div>
      <Segments
        label="Year"
        options={[...years.map((year) => ({ value: year, name: String(year) })), { value: undefined, name: 'All' }]}
        value={filters.year}
        onChange={setYear}
      />
    </div>
  )
}
