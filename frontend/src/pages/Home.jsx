import { useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router'
import { useDashboard, useProgress } from '../api/dashboard.js'
import BarList from '../components/BarList.jsx'
import ErrorCard from '../components/ErrorCard.jsx'
import Icon from '../components/Icon.jsx'
import Skeleton from '../components/Skeleton.jsx'
import TrendChart from '../components/TrendChart.jsx'
import WorldMap from '../components/WorldMap.jsx'
import { formatCount, formatMoney, formatPeriod } from '../data/format.js'

const YEARS = [2021, 2022, 2023, 2024, 2025]
const IDEAS = [
  'Top 5 artists by revenue in 2025',
  'Which countries brought the most revenue in 2024?',
  'Monthly sales in 2025',
]
const HIDE_KEY = 'queryai-hide-get-started'

export default function Home() {
  const { user } = useOutletContext()
  const [isStartHidden, setIsStartHidden] = useState(() => localStorage.getItem(HIDE_KEY) === 'yes')

  const hideStart = () => {
    localStorage.setItem(HIDE_KEY, 'yes')
    setIsStartHidden(true)
  }

  return (
    <>
      <div className="grid gap-[18px] lg:auto-cols-fr lg:grid-flow-col">
        <AskBox firstName={user.name.split(' ')[0]} />
        {!isStartHidden && <GetStarted onHide={hideStart} />}
      </div>
      <SalesOverview />
    </>
  )
}

function AskBox({ firstName }) {
  const [question, setQuestion] = useState('')
  const navigate = useNavigate()
  const ask = (text) => navigate('/chat', { state: { question: text } })

  const submit = (event) => {
    event.preventDefault()
    if (question.trim()) ask(question.trim())
  }

  return (
    <section className="flex flex-col justify-center gap-[18px] rounded-[14px] border border-line bg-side p-7 text-side-ink">
      <h2 className="text-3xl">What do you want to know, {firstName}?</h2>
      <form onSubmit={submit} className="flex gap-2 rounded-2xl bg-card p-2 text-ink">
        <input
          aria-label="Your question"
          className="min-w-0 flex-1 bg-transparent px-3.5 text-[17px] placeholder:text-quiet"
          placeholder="Monthly sales in 2025"
          autoComplete="off"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
        />
        <button type="submit" className="btn btn-primary">Ask</button>
      </form>
      <div className="flex flex-wrap gap-2">
        {IDEAS.map((idea) => (
          <button key={idea} type="button" className="btn bg-side-hover text-left font-medium whitespace-normal" onClick={() => ask(idea)}>
            {idea}
          </button>
        ))}
      </div>
    </section>
  )
}

function GetStarted({ onHide }) {
  const { data: progress } = useProgress()
  const steps = [
    { title: 'Ask your first question', text: 'Try one of the ideas', path: '/chat', done: progress?.asked_question },
    { title: 'Make a chart', text: 'Choose bar, line or pie', path: '/studio', done: progress?.opened_chart },
    { title: 'Share a report', text: 'Save an answer as PDF or Excel', path: '/reports', done: progress?.exported_report },
  ]

  return (
    <section className="card">
      <div className="flex items-center justify-between gap-3">
        <div>
          <h2 className="text-[22px]">Get started</h2>
          <p className="text-quiet">{steps.filter((step) => step.done).length} of 3 done</p>
        </div>
        <button type="button" className="btn btn-quiet" onClick={onHide}>Hide</button>
      </div>
      <div className="-mx-2 mt-3 flex flex-col gap-1">
        {steps.map(({ title, text, path, done }) => (
          <Link key={path} to={path} className="flex min-h-[52px] items-center gap-3 rounded-[14px] px-3 py-2 transition-colors hover:bg-raised">
            <span className={`${done ? 'role-1' : 'role-3'} grid size-8 place-items-center rounded-full bg-tint text-role`}>
              <Icon name={done ? 'check' : 'next'} size={16} strokeWidth={3} />
            </span>
            <span className="flex-1">
              <strong className="block">{title}</strong>
              <span className="text-[13px] text-quiet">{text}</span>
            </span>
            {done && <span className="text-[13px] text-quiet">Done</span>}
          </Link>
        ))}
      </div>
    </section>
  )
}

function SalesOverview() {
  const [year, setYear] = useState(2025)
  const { data, error, isPending, refetch } = useDashboard(year)

  return (
    <>
      <div className="flex flex-wrap gap-2" role="group" aria-label="Year">
        {[...YEARS, null].map((option) => (
          <button key={option ?? 'all'} type="button" className="chip" aria-pressed={option === year} onClick={() => setYear(option)}>
            {option ?? 'All years'}
          </button>
        ))}
      </div>
      {error && <ErrorCard error={error} onRetry={refetch} />}
      {isPending && <SalesSkeleton />}
      {data && !error && <SalesCards data={data} />}
    </>
  )
}

function SalesSkeleton() {
  return (
    <>
      <div className="grid gap-[18px] sm:grid-cols-2 lg:grid-cols-4">
        {['Revenue', 'Invoices', 'Customers', 'Tracks'].map((name) => <Skeleton key={name} className="h-32" />)}
      </div>
      <Skeleton className="h-80" />
    </>
  )
}

const TOTALS = [
  { key: 'revenue', name: 'Revenue', format: formatMoney },
  { key: 'invoices', name: 'Invoices', format: formatCount },
  { key: 'customers', name: 'Customers', format: formatCount },
  { key: 'tracks_sold', name: 'Tracks sold', format: formatCount },
]

function compareWithLastYear({ year, totals, previous_totals: previous }, key, format) {
  if (!year) return '2021 to 2025'
  if (!previous) return 'First year of data'
  const change = totals[key] - previous[key]
  if (change === 0) return `Same as ${year - 1}`
  return `${format(Math.abs(change))} ${change > 0 ? 'more' : 'less'} than ${year - 1}`
}

function SalesCards({ data }) {
  const trend = data.trend.map((row) => ({ name: formatPeriod(row.period), value: row.revenue }))
  const best = trend.reduce((top, row) => (row.value > top.value ? row : top))
  const artists = data.top_artists.map((row) => ({ name: row.artist, value: row.revenue }))
  const genres = data.genres.map((row) => ({ name: row.genre, value: row.revenue }))

  return (
    <>
      <div className="grid gap-[18px] sm:grid-cols-2 lg:grid-cols-4">
        {TOTALS.map(({ key, name, format }, index) => (
          <section key={key} className={`card role-${index + 1}`}>
            <h2 className="flex items-center gap-2 font-sans text-[15px] font-semibold tracking-normal">
              <span className="size-2.5 rounded-[3px] bg-role" aria-hidden="true" />
              {name}
            </h2>
            <p className="mt-1.5 font-display text-[38px] leading-tight font-bold">{format(data.totals[key])}</p>
            <p className="text-[13px] text-quiet">{compareWithLastYear(data, key, format)}</p>
          </section>
        ))}
      </div>

      <div className="grid gap-[18px] lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
        <section className="card">
          <h2 className="text-xl">{data.year ? `Revenue by month, ${data.year}` : 'Revenue by year'}</h2>
          <p className="mt-1 mb-3 text-quiet">
            Best {data.year ? 'month' : 'year'}: {best.name}, with {formatMoney(best.value)}
          </p>
          <TrendChart rows={trend} format={formatMoney} />
        </section>
        <section className="card">
          <h2 className="mb-3.5 text-xl">Top artists</h2>
          <BarList rows={artists} format={formatMoney} color="var(--c2)" nameWidth={110} />
        </section>
      </div>

      <div className="grid gap-[18px] lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3.5 text-xl">Revenue by genre</h2>
          <BarList rows={genres} format={formatMoney} color="var(--c3)" />
        </section>
        <section className="card">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3">
            <h2 className="text-xl">Where sales come from</h2>
            <Link to="/maps" className="btn btn-quiet">See the full map</Link>
          </div>
          <WorldMap countries={data.countries} />
        </section>
      </div>
    </>
  )
}
