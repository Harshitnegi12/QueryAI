import { lazy, Suspense } from 'react'
import { Link } from 'react-router'
import { capitalise, formatShort } from '../../data/format.js'
import { measureFormat, toBars } from '../../data/sales.js'
import { useDataset } from '../../stores/datasetStore.js'
import { useHome } from '../../stores/homeStore.js'
import BarList from '../BarList.jsx'
import CardTitle from '../CardTitle.jsx'
import Skeleton from '../Skeleton.jsx'

const SalesMap = lazy(() => import('../maps/SalesMap.jsx'))

const LIST_SHOWN = 8
const PLACES_SHOWN = 5

/** An average cannot be split into parts, so the lists show revenue then. */
export const useListMeasure = () => useHome(({ measure }) => (measure === 'average' ? 'revenue' : measure))

/** Bars that filter the whole page when they are clicked. `kind` is category or place. */
function PickBars({ kind, rows, shown }) {
  const { filters, toggle } = useHome()
  const { currency } = useDataset()
  const measure = useListMeasure()
  return (
    <BarList
      rows={toBars(rows, measure).slice(0, shown)}
      format={(value) => formatShort(value, measureFormat(measure, currency))}
      picked={filters[kind]}
      onPick={(name) => toggle(kind, name)}
    />
  )
}

export function CategoriesCard({ data }) {
  const { words } = useDataset()
  return (
    <section className="card">
      <div className="mb-2.5"><CardTitle icon="music" role={2}>{capitalise(words.category[1])}</CardTitle></div>
      <PickBars kind="category" rows={data.categories} shown={LIST_SHOWN} />
    </section>
  )
}

export function PlacesList({ data }) {
  const { words } = useDataset()
  return (
    <section className="card">
      <div className="mb-2.5"><CardTitle icon="pin" role={4}>{capitalise(words.place[1])}</CardTitle></div>
      <PickBars kind="place" rows={data.places} shown={LIST_SHOWN} />
    </section>
  )
}

/** The small map, with the best places below it unless `mapOnly` is set. */
export function PlacesCard({ data, mapOnly = false }) {
  const { filters, toggle } = useHome()
  const { words } = useDataset()
  const measure = useListMeasure()
  return (
    <section className="card">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
        <CardTitle icon="pin" role={4}>Where {words.order[1]} come from</CardTitle>
        <Link to="/maps" className="btn-link">Open the map</Link>
      </div>
      <Suspense fallback={<Skeleton className="h-[380px]" />}>
        <SalesMap rows={data.places} measure={measure} picked={filters.place} onPick={(name) => toggle('place', name)} isSmall />
      </Suspense>
      {!mapOnly && <div className="mt-3"><PickBars kind="place" rows={data.places} shown={PLACES_SHOWN} /></div>}
    </section>
  )
}
