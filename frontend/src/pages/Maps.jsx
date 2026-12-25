import { useState } from 'react'
import { useCountries } from '../api/data.js'
import ErrorCard from '../components/ErrorCard.jsx'
import Skeleton from '../components/Skeleton.jsx'
import WorldMap, { MapKey } from '../components/WorldMap.jsx'
import { formatCount, formatMoney } from '../data/format.js'

export default function Maps() {
  const { data: countries, error, isPending, refetch } = useCountries()
  const [selected, setSelected] = useState('USA')

  if (isPending) return <Skeleton className="h-[480px]" />
  if (error) return <ErrorCard error={error} onRetry={refetch} />

  const total = countries.reduce((sum, row) => sum + row.revenue, 0)
  const current = countries.find((row) => row.country === selected)
  const share = ((current.revenue / total) * 100).toFixed(1)

  return (
    <div className="grid items-start grid-cols-1 gap-[18px] lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
      <section className="card">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3" aria-live="polite">
          <div>
            <h2 className="text-2xl">{current.country}</h2>
            <p className="text-quiet">
              {formatCount(current.invoices)} invoices, {current.customers} {current.customers === 1 ? 'customer' : 'customers'}, {share}% of all revenue
            </p>
          </div>
          <p className="text-4xl leading-none font-semibold tracking-tight text-accent">{formatMoney(current.revenue)}</p>
        </div>
        <WorldMap countries={countries} selected={selected} onSelect={setSelected} />
        <MapKey />
      </section>
      <ul className="card max-h-[520px] overflow-y-auto p-3" aria-label="Countries by revenue">
        {countries.map(({ country, revenue }) => (
          <li key={country}>
            <button
              type="button"
              className="chip flex w-full items-center justify-between gap-3 border-transparent"
              aria-pressed={country === selected}
              onClick={() => setSelected(country)}
            >
              {country}
              <span className="tabular-nums">{formatMoney(revenue)}</span>
            </button>
          </li>
        ))}
      </ul>
    </div>
  )
}
