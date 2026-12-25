import { lazy } from 'react'
import { usePlaces } from '../../api/data.js'
import { formatShort } from '../../data/format.js'
import { HEAT, heatStart } from '../../data/heat.js'
import { measureFormat, measureName } from '../../data/sales.js'
import { useDataset } from '../../stores/datasetStore.js'
import ErrorCard from '../ErrorCard.jsx'
import Skeleton from '../Skeleton.jsx'
import WorldMap from './WorldMap.jsx'

// Loaded only when the shopping store is shown.
const IndiaMap = lazy(() => import('./IndiaMap.jsx'))

/**
 * Sales by place, from light yellow to red. Chinook has a map of the world, the shop one of India.
 * `highest` keeps the colours the same while months change. It is the largest row when left out.
 */
export default function SalesMap({ rows, measure, highest, picked, onPick, isSmall = false }) {
  const { key, currency, words } = useDataset()
  const { data: places, error, isPending, refetch } = usePlaces()
  if (isPending) return <Skeleton className={isSmall ? 'h-[380px]' : 'h-[560px]'} />
  if (error) return <ErrorCard error={error} onRetry={refetch} />

  const values = Object.fromEntries(rows.map((row) => [row.name, row[measure]]))
  const top = highest ?? Math.max(...Object.values(values), 0)
  const format = (value) => formatShort(value, measureFormat(measure, currency))
  const Map = key === 'shop' ? IndiaMap : WorldMap
  return (
    <>
      <Map places={places} values={values} highest={top} format={format} picked={picked} onPick={onPick} isSmall={isSmall} />
      <MapKey name={measureName(measure, words)} highest={top} format={format} />
    </>
  )
}

/** What the colours mean, with the amount where each one starts. */
export function MapKey({ name, highest, format }) {
  return (
    <div className="mt-3">
      <p className="mb-1.5 text-[13px] font-medium">{name}, low to high</p>
      <ul className="grid grid-cols-5 gap-0.5 text-[12.5px] text-quiet">
        {HEAT.map((colour, level) => (
          <li key={colour}>
            <span className="mb-1 block h-3" style={{ background: colour }} />
            {level ? `${format(Math.round(heatStart(level, highest)))} +` : `Under ${format(Math.round(heatStart(1, highest)))}`}
          </li>
        ))}
      </ul>
    </div>
  )
}
