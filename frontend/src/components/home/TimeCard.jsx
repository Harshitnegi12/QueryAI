import { formatValue } from '../../data/format.js'
import { useTimeSeries } from '../../hooks/useTimeSeries.js'
import CardTitle from '../CardTitle.jsx'
import TrendChart from '../TrendChart.jsx'
import CompareButton from './CompareButton.jsx'

/** The big chart: months of one year, or all years. Clicking a point opens it. `isSoft` rounds the line. */
export default function TimeCard({ data, isSoft }) {
  const { title, name, names, rows, best, format, period, previous, picked, pick } = useTimeSeries(data)
  return (
    <section className="card" data-tour="chart">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle icon="trend">{title}</CardTitle>
          <p className="mt-1 text-quiet">
            Best {period}: {names[best]}, with {formatValue(rows[best].value, format)}. Click a {period} to {period === 'month' ? 'look closer' : 'open it'}.
          </p>
        </div>
        <CompareButton data={data} />
      </div>
      <TrendChart rows={rows} name={name} format={format} previous={previous} isSoft={isSoft} picked={picked} onPick={pick} />
    </section>
  )
}
