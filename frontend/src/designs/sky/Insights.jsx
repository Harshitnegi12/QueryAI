import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { askPlan } from '../../api/chat.js'
import { errorMessage } from '../../api/client.js'
import { useDashboard } from '../../api/dashboard.js'
import Icon from '../../components/Icon.jsx'
import { formatMoney, formatShort, MONTHS } from '../../data/format.js'
import { changeOf, percentOf, sumOf } from '../../data/sales.js'
import { useDataset } from '../../stores/datasetStore.js'
import { useHome } from '../../stores/homeStore.js'
import { usePanel } from '../../stores/panelStore.js'
import { useToast } from '../../stores/toastStore.js'

/** What the numbers on the page mean. Every fact is worked out here, no AI writes it. */
export default function Insights({ data }) {
  return (
    <aside className="sky-insights">
      <div>
        <div className="flex items-center gap-3">
          <span className="sky-icon sky-blue"><Icon name="sparkle" /></span>
          <h2>AI Insights</h2>
        </div>
        <Story data={data} />
      </div>
      <YearBars />
      <Takeaways data={data} />
      <ReportButton />
    </aside>
  )
}

const topBy = (rows) => rows.reduce((top, row) => (row.revenue > top.revenue ? row : top))

function Story({ data }) {
  const { year } = useHome((state) => state.filters)
  const { currency, words } = useDataset()
  const change = changeOf(data, 'revenue')
  const top = topBy(data.products)
  return (
    <p className="mt-3.5 leading-relaxed">
      {change === null
        ? `Revenue ${year ? `in ${year}` : 'over all years'} is `
        : `Revenue ${change < 0 ? 'fell' : 'grew'} by `}
      <strong className="font-semibold">{change === null ? formatMoney(data.totals.revenue, currency) : `${Math.abs(change).toFixed(1)}%`}</strong>
      {change !== null && ` compared with ${year - 1}`}. {top.name} is the top {words.product[0]}.
    </p>
  )
}

/** Revenue of every year. Clicking a bar picks the year. */
function YearBars() {
  const { filters, setYear } = useHome()
  const { currency, years } = useDataset()
  const { data } = useDashboard({ ...filters, year: undefined, month: undefined })
  const rows = data?.series ?? years.map((name) => ({ name, revenue: 0 }))
  const highest = topBy(rows).revenue || 1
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

function Takeaways({ data }) {
  const { filters, toggle, setYear } = useHome()
  const { currency, words } = useDataset()
  const open = usePanel((state) => state.open)
  const artist = topBy(data.products)
  const place = topBy(data.places)
  const best = topBy(data.series)
  const share = percentOf(place.revenue, sumOf(data.places, 'revenue')).toFixed(0)

  const facts = [
    { text: `${artist.name} leads with ${formatMoney(artist.revenue, currency)}`, go: () => open({ kind: 'product', name: artist.name, year: filters.year }) },
    { text: `${place.name} brings ${share}% of revenue, the most of all ${words.place[1]}`, go: () => toggle('place', place.name) },
    filters.year
      ? { text: `${MONTHS[best.name - 1]} is the best month with ${formatMoney(best.revenue, currency)}`, go: () => toggle('month', best.name) }
      : { text: `${best.name} is the best year with ${formatMoney(best.revenue, currency)}`, go: () => setYear(best.name) },
  ]
  return (
    <div className="sky-wide border-t border-line pt-3.5">
      <h3 className="mb-1">Key takeaways</h3>
      {facts.map(({ text, go }) => (
        <button key={text} type="button" className="sky-fact" onClick={go}>
          <span><Icon name="check" size={12} strokeWidth={3.4} /></span>
          {text}
        </button>
      ))}
    </div>
  )
}

/** Makes the monthly revenue answer of the chosen year, without the AI, and opens it in Reports. */
function ReportButton() {
  const year = useHome((state) => state.filters.year)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const report = useMutation({
    mutationFn: () => askPlan({ group: 'month', measure: 'revenue', year: year ?? null }),
    onSuccess: async ({ id }) => {
      await queryClient.invalidateQueries({ queryKey: ['history'] })
      navigate(`/reports?answer=${id}`)
    },
    onError: (error) => useToast.getState().say(errorMessage(error)),
  })
  return (
    <button type="button" className="sky-wide btn btn-primary px-2.5" disabled={report.isPending} onClick={() => report.mutate()}>
      View detailed report
    </button>
  )
}
