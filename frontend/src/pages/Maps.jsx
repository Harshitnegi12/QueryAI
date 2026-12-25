import { useEffect, useState } from 'react'
import { usePlaces, usePlacesByMonth } from '../api/data.js'
import { useDashboard } from '../api/dashboard.js'
import BarList from '../components/BarList.jsx'
import ErrorCard from '../components/ErrorCard.jsx'
import Icon from '../components/Icon.jsx'
import Segments from '../components/Segments.jsx'
import Skeleton from '../components/Skeleton.jsx'
import SalesMap from '../components/maps/SalesMap.jsx'
import { capitalise, formatShort, formatValue, MONTHS } from '../data/format.js'
import { heatColour } from '../data/heat.js'
import { measureFormat, measureName, percentOf, sumOf, toBars, TOTAL_MEASURES } from '../data/sales.js'
import { useDataset } from '../stores/datasetStore.js'
import { usePanel } from '../stores/panelStore.js'

const MONTH_TIME = 900
const LISTED = 12
const BEST_SHOWN = 4

export default function Maps() {
  const { years } = useDataset()
  const [year, setYear] = useState(years.at(-1))
  const [measure, setMeasure] = useState('revenue')
  const choice = { year, setYear, measure, setMeasure }
  return year ? <YearMap key={year} {...choice} /> : <AllYearsMap {...choice} />
}

function AllYearsMap(choice) {
  const { data, error, isPending, refetch } = usePlaces()
  if (isPending) return <Skeleton className="h-[560px]" />
  if (error) return <ErrorCard error={error} onRetry={refetch} />
  return <MapPage {...choice} rows={data} when="all years" />
}

/** One year, which can be stepped through month by month. */
function YearMap(choice) {
  const { year, measure } = choice
  const { data: months, error, isPending, refetch } = usePlacesByMonth(year)
  const [month, setMonth] = useState(null)
  const [isPlaying, setIsPlaying] = useState(false)

  useEffect(() => {
    if (!isPlaying) return
    const timer = setTimeout(() => {
      const isLast = month === MONTHS.length - 1
      setMonth(isLast ? null : month + 1)
      if (isLast) setIsPlaying(false)
    }, MONTH_TIME)
    return () => clearTimeout(timer)
  }, [isPlaying, month])

  if (isPending) return <Skeleton className="h-[560px]" />
  if (error) return <ErrorCard error={error} onRetry={refetch} />

  const play = () => {
    setMonth(isPlaying ? month : 0)
    setIsPlaying(!isPlaying)
  }
  const isMonth = month !== null
  return (
    <MapPage
      {...choice}
      month={isMonth ? month + 1 : undefined}
      rows={isMonth ? months[month] : addUp(months)}
      // The same colours for all months, so a month with few sales looks pale.
      highest={isMonth ? Math.max(...months.flat().map((row) => row[measure])) : undefined}
      when={isMonth ? `${MONTHS[month]} ${year}` : `all of ${year}`}
    >
      <div className="mt-4 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-primary" onClick={play}>
          <Icon name={isPlaying ? 'stop' : 'play'} size={18} />
          {isPlaying ? 'Stop' : 'Play the year'}
        </button>
        <div className="grid min-w-[260px] flex-1 grid-cols-12 gap-1">
          {MONTHS.map((name, index) => (
            <button
              key={name}
              type="button"
              aria-label={name}
              aria-pressed={index === month}
              className={`min-h-11 rounded-md text-center font-medium ${index === month ? 'bg-accent text-on-accent' : 'bg-raised hover:bg-line'}`}
              onClick={() => {
                setIsPlaying(false)
                setMonth(index === month ? null : index)
              }}
            >
              {name[0]}
            </button>
          ))}
        </div>
      </div>
    </MapPage>
  )
}

/** Adds the twelve months of each place together. */
function addUp(months) {
  const totals = {}
  for (const row of months.flat()) {
    const total = (totals[row.name] ??= { name: row.name, area: row.area, revenue: 0, orders: 0, units: 0 })
    TOTAL_MEASURES.forEach((measure) => { total[measure] += row[measure] })
  }
  return Object.values(totals)
}

function MapPage({ year, setYear, month, measure, setMeasure, rows, highest, when, children }) {
  const { currency, words, years } = useDataset()
  const [picked, setPicked] = useState(null)
  const togglePicked = (name) => setPicked(name === picked ? null : name)
  const format = (value) => formatShort(value, measureFormat(measure, currency))
  const bars = toBars(rows, measure)
  const top = highest ?? bars[0].value

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Segments label="Measure" options={TOTAL_MEASURES.map((name) => ({ value: name, name: measureName(name, words) }))} value={measure} onChange={setMeasure} />
        <Segments label="Year" options={[...years.map((value) => ({ value, name: String(value) })), { value: undefined, name: 'All' }]} value={year} onChange={setYear} />
      </div>
      <div className="grid grid-cols-1 items-start gap-[18px] xl:grid-cols-[minmax(0,1.9fr)_minmax(290px,1fr)]">
        <section className="card">
          <h2 className="mb-3 text-[17px]" aria-live="polite">{measureName(measure, words)}, {when}</h2>
          <SalesMap rows={rows} measure={measure} highest={highest} picked={picked} onPick={togglePicked} />
          {children}
        </section>
        <div className="flex min-w-0 flex-col gap-[18px]">
          {picked && (
            <PlaceCard
              name={picked}
              year={year}
              month={month}
              value={formatValue(rows.find((row) => row.name === picked)?.[measure] ?? 0, measureFormat(measure, currency))}
              share={percentOf(rows.find((row) => row.name === picked)?.[measure] ?? 0, sumOf(rows, measure))}
              onClose={() => setPicked(null)}
            />
          )}
          <section className="card">
            <h2 className="mb-2">{capitalise(words.place[1])} by {measureName(measure, words).toLowerCase()}</h2>
            {bars.slice(0, LISTED).map(({ name, value }) => (
              <button key={name} type="button" className="pick-row min-h-11" aria-pressed={name === picked} onClick={() => togglePicked(name)}>
                <span className="size-3.5 shrink-0 rounded-full" style={{ background: heatColour(value, top) }} />
                <span className="flex-1 truncate">{name}</span>
                <span className="font-medium tabular-nums">{format(value)}</span>
              </button>
            ))}
          </section>
        </div>
      </div>
    </>
  )
}

/** The picked city with its best products. */
function PlaceCard({ name, year, month, value, share, onClose }) {
  const { currency, words } = useDataset()
  const open = usePanel((state) => state.open)
  const { data, isPlaceholderData } = useDashboard({ year, month, place: name })
  const best = data && !isPlaceholderData ? toBars(data.products, 'revenue').slice(0, BEST_SHOWN) : null

  return (
    <section className="card animate-page border-accent">
      <div className="flex items-start justify-between gap-3">
        <div>
          <h2 className="text-xl">{name}</h2>
          <p className="text-quiet">{share.toFixed(1)}% of the total</p>
        </div>
        <button type="button" className="btn btn-quiet w-11 px-0" aria-label="Close" onClick={onClose}><Icon name="close" /></button>
      </div>
      <p className="my-2 text-[28px] font-semibold tracking-tight text-accent">{value}</p>
      <h3 className="mt-3 mb-1 text-[15px]">Best {words.product[1]} here</h3>
      {!best && <Skeleton className="h-36" />}
      {best?.length === 0 && <p className="text-quiet">Nothing was sold for this choice.</p>}
      {best?.length > 0 && (
        <BarList rows={best} format={(amount) => formatShort(amount, currency)} onPick={(product) => open({ kind: 'product', name: product, year })} />
      )}
      <button type="button" className="btn btn-quiet mt-3 w-full" onClick={() => open({ kind: 'place', name, year })}>See all details</button>
    </section>
  )
}
