import { useState } from 'react'
import { usePlaces } from '../api/data.js'
import ErrorCard from '../components/ErrorCard.jsx'
import PlaceMap, { MapKey } from '../components/PlaceMap.jsx'
import Skeleton from '../components/Skeleton.jsx'
import { formatCount, formatMoney } from '../data/format.js'
import { useDataset } from '../stores/datasetStore.js'

const plural = (count, word) => `${formatCount(count)} ${word}${count === 1 ? '' : 's'}`

export default function Maps() {
  const { data: places, error, isPending, refetch } = usePlaces()
  const { currency, placeName } = useDataset()
  const [picked, setPicked] = useState(null)

  if (isPending) return <Skeleton className="h-[480px]" />
  if (error) return <ErrorCard error={error} onRetry={refetch} />

  const total = places.reduce((sum, row) => sum + row.revenue, 0)
  const current = places.find((row) => row.place === picked) ?? places[0]
  const share = ((current.revenue / total) * 100).toFixed(1)

  return (
    <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
      <section className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3" aria-live="polite">
          <div>
            <h2 className="text-2xl">{current.place}{current.area && current.area !== current.place && <span className="text-base font-normal text-quiet">, {current.area}</span>}</h2>
            <p className="text-quiet">
              {plural(current.orders, 'order')}, {plural(current.customers, 'customer')}, {share}% of all revenue
            </p>
          </div>
          <p className="text-4xl leading-none font-semibold tracking-tight text-accent">{formatMoney(current.revenue, currency)}</p>
        </div>
        <PlaceMap places={places} currency={currency} selected={current.place} onSelect={setPicked} />
        <MapKey places={places} currency={currency} />
      </section>
      <section className="card p-3">
        <h2 className="px-2 pt-1 pb-2">All {places.length} {placeName}</h2>
        <ul className="max-h-[560px] overflow-y-auto">
          {places.map(({ place, revenue }) => (
            <li key={place}>
              <button
                type="button"
                className="chip flex w-full items-center justify-between gap-3 border-transparent"
                aria-pressed={place === current.place}
                onClick={() => setPicked(place)}
              >
                {place}
                <span className="tabular-nums">{formatMoney(revenue, currency)}</span>
              </button>
            </li>
          ))}
        </ul>
      </section>
    </div>
  )
}
