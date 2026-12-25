import { formatValue, MONTHS, shortMonth } from '../../data/format.js'
import { measureFormat, measureName, valueOf } from '../../data/sales.js'
import { useDataset } from '../../stores/datasetStore.js'
import { useHome } from '../../stores/homeStore.js'
import CardTitle from '../CardTitle.jsx'
import TrendChart from '../TrendChart.jsx'

/** The big chart: months of one year, or all years. Clicking a point opens it. `isSoft` rounds the line. */
export default function TimeCard({ data, isSoft }) {
  const { filters, measure, isComparing, toggleComparing, toggle, setYear } = useHome()
  const { currency, words, years } = useDataset()
  const format = measureFormat(measure, currency)
  const { year } = filters

  const values = data.series.map((row) => valueOf(row, measure))
  const best = values.indexOf(Math.max(...values))
  const names = year ? MONTHS : years.map(String)
  const rows = names.map((name, index) => ({ name: year ? shortMonth(name) : name, value: values[index] ?? 0 }))
  const previous = data.previous_series && isComparing
    ? { name: year - 1, values: data.previous_series.map((row) => valueOf(row, measure)) }
    : undefined

  return (
    <section className="card">
      <div className="mb-3 flex flex-wrap items-start justify-between gap-3">
        <div>
          <CardTitle icon="trend">{measureName(measure, words)} {year ? `by month, ${year}` : 'by year'}</CardTitle>
          <p className="mt-1 text-quiet">
            Best {year ? 'month' : 'year'}: {names[best]}, with {formatValue(values[best], format)}.
            {year ? ' Click a month to look closer.' : ' Click a year to open it.'}
          </p>
        </div>
        {data.previous_series && (
          <button type="button" className="chip" aria-pressed={isComparing} onClick={toggleComparing}>
            Compare with {year - 1}
          </button>
        )}
      </div>
      <TrendChart
        rows={rows}
        name={measureName(measure, words)}
        format={format}
        previous={previous}
        isSoft={isSoft}
        picked={filters.month ? filters.month - 1 : undefined}
        onPick={(index) => (year ? toggle('month', index + 1) : setYear(years[index]))}
      />
    </section>
  )
}
