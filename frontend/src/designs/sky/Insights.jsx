import { useDashboard } from '../../api/dashboard.js'
import ReportButton from '../../components/home/ReportButton.jsx'
import Icon from '../../components/Icon.jsx'
import { formatShort } from '../../data/format.js'
import { useInsights } from '../../hooks/useInsights.js'
import { useDataset } from '../../stores/datasetStore.js'
import { useHome } from '../../stores/homeStore.js'

/** What the numbers on the page mean, with the revenue of every year. */
export default function Insights({ data }) {
  const { story: [start, number, end], facts } = useInsights(data)
  return (
    <aside className="sky-insights">
      <div>
        <div className="flex items-center gap-3">
          <span className="sky-icon sky-blue"><Icon name="sparkle" /></span>
          <h2>AI Insights</h2>
        </div>
        <p className="mt-3.5 leading-relaxed">{start}<strong className="font-semibold">{number}</strong>{end}</p>
      </div>
      <YearBars />
      <div className="sky-wide border-t border-line pt-3.5">
        <h3 className="mb-1">Key takeaways</h3>
        {facts.map(({ text, go }) => (
          <button key={text} type="button" className="sky-fact" onClick={go}>
            <span><Icon name="check" size={12} strokeWidth={3.4} /></span>
            {text}
          </button>
        ))}
      </div>
      <ReportButton className="sky-wide btn btn-primary px-2.5" />
    </aside>
  )
}

/** Clicking a bar picks the year. */
function YearBars() {
  const { filters, setYear } = useHome()
  const { currency, years } = useDataset()
  const { data } = useDashboard({ ...filters, year: undefined, month: undefined })
  const rows = data?.series ?? years.map((name) => ({ name, revenue: 0 }))
  const highest = Math.max(...rows.map((row) => row.revenue)) || 1
  return (
    <div className="sky-years" role="group" aria-label="Revenue by year">
      {rows.map(({ name, revenue }) => (
        <button key={name} type="button" title={`${name}: ${formatShort(revenue, currency)}`} aria-pressed={name === filters.year} onClick={() => setYear(name)}>
          <span style={{ height: `${(revenue / highest) * 100}%` }} />
          {name}
        </button>
      ))}
    </div>
  )
}
