import { Change, MEASURE_FORMATS } from '../../components/home/NumberCards.jsx'
import ReportButton from '../../components/home/ReportButton.jsx'
import CountUp from '../../components/motion/CountUp.jsx'
import Sparkline from '../../components/Sparkline.jsx'
import TrendChart from '../../components/TrendChart.jsx'
import { formatShort, formatValue } from '../../data/format.js'
import { measureFormat, measureName, SALES_CARDS, valueOf } from '../../data/sales.js'
import { useInsights } from '../../hooks/useInsights.js'
import { useTimeSeries } from '../../hooks/useTimeSeries.js'
import { useDataset } from '../../stores/datasetStore.js'
import { useHome } from '../../stores/homeStore.js'

/** Four totals in one strip, each with its own line. The chosen one is marked on top. */
export function NumberStrip({ data }) {
  const { measure: chosen, setMeasure } = useHome()
  const { currency, words } = useDataset()
  return (
    <div className="desk-strip">
      {SALES_CARDS.map(({ measure }) => (
        <button key={measure} type="button" aria-pressed={measure === chosen} onClick={() => setMeasure(measure)}>
          <span>{measureName(measure, words)}</span>
          <strong><CountUp value={valueOf(data.totals, measure)} format={MEASURE_FORMATS[measureFormat(measure, currency)]} /></strong>
          <Change data={data} measure={measure} />
          <Sparkline values={data.series.map((row) => valueOf(row, measure))} />
        </button>
      ))}
    </div>
  )
}

export function InsightLine({ data }) {
  const { story: [start, number, end] } = useInsights(data)
  return (
    <p className="desk-insight">
      {start}<strong className="font-semibold">{number}</strong>{end}{' '}
      <ReportButton className="btn-link ml-1">Open the report</ReportButton>
    </p>
  )
}

/** The big chart with the exact value of each month right under it. */
export function TimePanel({ data }) {
  const { title, name, names, rows, best, format, period, previous, picked, pick } = useTimeSeries(data)
  return (
    <section className="card desk-time" data-tour="chart">
      <div className="mb-2 flex flex-wrap items-center justify-between gap-x-3">
        <h2>{title}</h2>
        <span className="text-[13px] text-quiet">Best {period}: {names[best]}, with {formatValue(rows[best].value, format)}</span>
      </div>
      <TrendChart rows={rows} name={name} format={format} previous={previous} />
      <div className="desk-values" role="group" aria-label={`Pick a ${period}`}>
        {rows.map((row, index) => (
          <button key={row.name} type="button" aria-pressed={index === picked} onClick={() => pick(index)}>
            {row.name}
            <strong>{formatShort(row.value, format)}</strong>
          </button>
        ))}
      </div>
    </section>
  )
}
