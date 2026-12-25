import CompareButton from '../../components/home/CompareButton.jsx'
import { useListMeasure } from '../../components/home/FilterLists.jsx'
import { Change, MEASURE_FORMATS } from '../../components/home/NumberCards.jsx'
import ReportButton from '../../components/home/ReportButton.jsx'
import Icon from '../../components/Icon.jsx'
import CountUp from '../../components/motion/CountUp.jsx'
import Ring from '../../components/Ring.jsx'
import { capitalise, formatShort, formatValue } from '../../data/format.js'
import { measureFormat, measureName, percentOf, SALES_CARDS, sumOf, toBars, valueOf } from '../../data/sales.js'
import { useInsights } from '../../hooks/useInsights.js'
import { useTimeSeries } from '../../hooks/useTimeSeries.js'
import { useDataset } from '../../stores/datasetStore.js'
import { useHome } from '../../stores/homeStore.js'
import { usePanel } from '../../stores/panelStore.js'
import Podium from './Podium.jsx'

const ARTISTS_SHOWN = 5
const GENRES_SHOWN = 4
const RING_COLOURS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--dim)']

/** Four totals. The chosen one is in the strong colour and the charts follow it. */
export function NumberTiles({ data }) {
  const { measure: chosen, setMeasure } = useHome()
  const { currency, words } = useDataset()
  return (
    <div className="bento-numbers">
      {SALES_CARDS.map(({ measure, icon }) => (
        <button key={measure} type="button" className="bento-number" aria-pressed={measure === chosen} onClick={() => setMeasure(measure)}>
          <span className="flex items-center justify-between font-semibold">{measureName(measure, words)}<Icon name={icon} size={19} /></span>
          <strong><CountUp value={valueOf(data.totals, measure)} format={MEASURE_FORMATS[measureFormat(measure, currency)]} /></strong>
          <Change data={data} measure={measure} />
        </button>
      ))}
    </div>
  )
}

/** Tall columns for the months. Only the picked or the best one is coloured. */
export function MonthsTile({ data }) {
  const { title, rows, names, best, format, period, previous, picked, pick } = useTimeSeries(data)
  const highest = Math.max(...rows.map((row) => row.value), ...(previous?.values ?? [])) || 1
  const strong = picked ?? best
  return (
    <section className="card bento-8 flex flex-col" data-tour="chart">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>{title}</h2>
        <CompareButton data={data} />
      </div>
      <p className="mt-1.5 text-quiet">
        Best {period}: {names[best]}, with {formatValue(rows[best].value, format)}.
        {previous && ` The thin grey bars are ${previous.name}.`}
      </p>
      <div className="bento-columns">
        {rows.map(({ name, value }, index) => (
          <button key={name} type="button" className={index === strong ? 'is-strong' : ''} aria-pressed={index === picked} aria-label={`${names[index]}: ${formatValue(value, format)}`} onClick={() => pick(index)}>
            <em>{formatShort(value, format)}</em>
            <span className="bento-pair">
              {previous && <span className="bento-old" style={{ height: `${(previous.values[index] / highest) * 100}%` }} />}
              <span style={{ height: `${(value / highest) * 100}%` }} />
            </span>
            <span className="max-md:hidden">{name}</span>
            <span className="md:hidden">{period === 'month' ? name[0] : name}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

/** The four largest genres as a ring, and the rest together. Clicking a name filters the page. */
export function GenresTile({ data }) {
  const { filters, toggle } = useHome()
  const { currency, words } = useDataset()
  const measure = useListMeasure()
  const all = toBars(data.categories, measure)
  const total = sumOf(all, 'value')
  const other = sumOf(all.slice(GENRES_SHOWN), 'value')
  const rows = [
    ...all.slice(0, GENRES_SHOWN).map((row) => ({ ...row, canPick: true })),
    ...(other > 0 ? [{ name: `Other ${words.category[1]}`, value: other }] : []),
  ].map((row, index) => ({ ...row, color: RING_COLOURS[index] }))

  return (
    <section className="card bento-4">
      <h2 className="mb-3">{capitalise(words.category[1])}</h2>
      <div className="relative mx-auto mb-3.5 w-[min(200px,70%)]">
        <Ring rows={rows} label={`Share of each ${words.category[0]}`} className="w-full" />
        <p className="absolute inset-0 grid place-content-center text-center text-[13.5px] text-quiet">
          <strong className="text-[23px] font-bold text-ink">{formatShort(total, measureFormat(measure, currency))}</strong>
          {measureName(measure, words).toLowerCase()}
        </p>
      </div>
      {rows.map(({ name, value, color, canPick }) => (
        <button key={name} type="button" className="bar-row bento-legend disabled:opacity-100" aria-pressed={filters.category === name} disabled={!canPick} onClick={() => toggle('category', name)}>
          <span className="size-3.5 rounded-[5px]" style={{ background: color }} />
          <span className="truncate">{name}</span>
          <strong className="font-semibold">{percentOf(value, total).toFixed(0)}%</strong>
        </button>
      ))}
    </section>
  )
}

export function ArtistsTile({ data }) {
  const { currency, words } = useDataset()
  const year = useHome((state) => state.filters.year)
  const open = usePanel((state) => state.open)
  const measure = useListMeasure()
  return (
    <section className="card bento-5 flex flex-col">
      <h2 className="mb-3">Top {words.product[1]}</h2>
      <Podium
        rows={toBars(data.products, measure).slice(0, ARTISTS_SHOWN)}
        format={(value) => formatShort(value, measureFormat(measure, currency))}
        onPick={(name) => open({ kind: 'product', name, year })}
      />
    </section>
  )
}

export function InsightsTile({ data }) {
  const { story: [start, number, end], facts } = useInsights(data)
  return (
    <section className="card bento-dark bento-5 flex flex-col">
      <h2>What the numbers say</h2>
      <p className="mt-3 mb-3 text-[19px] leading-normal">{start}<strong>{number}</strong>{end}</p>
      {facts.map(({ text, go }) => (
        <button key={text} type="button" className="bento-fact" onClick={go}>{text}<Icon name="next" size={18} /></button>
      ))}
      <div className="mt-auto pt-4"><ReportButton /></div>
    </section>
  )
}
