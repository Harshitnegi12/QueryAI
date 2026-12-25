import { useState } from 'react'
import { Link, useNavigate } from 'react-router'
import { useDashboard, useProgress } from '../api/dashboard.js'
import BarList from '../components/BarList.jsx'
import CountUp from '../components/motion/CountUp.jsx'
import ErrorCard from '../components/ErrorCard.jsx'
import Icon from '../components/Icon.jsx'
import Segments from '../components/Segments.jsx'
import Skeleton from '../components/Skeleton.jsx'
import TrendChart from '../components/TrendChart.jsx'
import WorldMap from '../components/WorldMap.jsx'
import { formatCount, formatMoney, formatPeriod } from '../data/format.js'
import { useChat } from '../stores/chatStore.js'

const YEARS = [
  ...[2021, 2022, 2023, 2024, 2025].map((year) => ({ value: year, name: String(year) })),
  { value: null, name: 'All years' },
]
const IDEAS = [
  'Top 5 artists by revenue in 2025',
  'Which countries brought the most revenue in 2024?',
  'Monthly sales in 2025',
]
const HIDE_KEY = 'queryai-hide-get-started'

export default function Home() {
  return (
    <>
      <AskBox />
      <GetStarted />
      <SalesOverview />
    </>
  )
}

function AskBox() {
  const [question, setQuestion] = useState('')
  const navigate = useNavigate()
  const askInChat = useChat((state) => state.ask)
  const ask = (text) => {
    askInChat(text)
    navigate('/chat')
  }

  const submit = (event) => {
    event.preventDefault()
    if (question.trim().length >= 3) ask(question.trim())
  }

  return (
    <section className="card pb-2.5">
      <form onSubmit={submit} className="flex gap-2.5">
        <input
          aria-label="Your question"
          className="field min-h-12 min-w-0 flex-1 text-base"
          placeholder="Ask about sales, artists, customers or tracks"
          autoComplete="off"
          minLength={3}
          maxLength={500}
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
        />
        <button type="submit" className="btn btn-primary min-h-12 px-6">Ask</button>
      </form>
      <div className="mt-2 flex flex-wrap items-center gap-x-[22px]">
        <span className="text-quiet">Try</span>
        {IDEAS.map((idea) => (
          <button key={idea} type="button" className="btn-link" onClick={() => ask(idea)}>{idea}</button>
        ))}
      </div>
    </section>
  )
}

/** Three first steps. Hidden once they are done, or when the employee hides them. */
function GetStarted() {
  const [isHidden, setIsHidden] = useState(() => localStorage.getItem(HIDE_KEY) === 'yes')
  const { data: progress } = useProgress()
  if (isHidden || !progress) return null

  const steps = [
    { name: 'Ask your first question', path: '/chat', done: progress.asked_question },
    { name: 'Make a chart', path: '/studio', done: progress.opened_chart },
    { name: 'Share a report', path: '/reports', done: progress.exported_report },
  ]
  const doneCount = steps.filter((step) => step.done).length
  if (doneCount === steps.length) return null

  const hide = () => {
    localStorage.setItem(HIDE_KEY, 'yes')
    setIsHidden(true)
  }

  return (
    <section className="card flex flex-wrap items-center gap-x-3 gap-y-1 py-2.5">
      <h2 className="mr-2 text-[14.5px] tracking-normal">
        Get started <span className="font-normal text-quiet">{doneCount} of 3</span>
      </h2>
      {steps.map(({ name, path, done }) => (
        <Link key={path} to={path} className="btn px-2.5 hover:bg-raised">
          <span className={`grid size-5 place-items-center rounded-full border-[1.5px] text-accent ${done ? 'border-accent' : 'border-quiet'}`}>
            {done && <Icon name="check" size={12} strokeWidth={3} />}
          </span>
          {name}
          {done && <span className="sr-only">(done)</span>}
        </Link>
      ))}
      <button type="button" className="btn-link ml-auto" onClick={hide}>Hide</button>
    </section>
  )
}

function SalesOverview() {
  const [year, setYear] = useState(2025)
  const { data, error, isPending, refetch } = useDashboard(year)

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[17px]">Sales overview</h2>
        <Segments label="Year" options={YEARS} value={year} onChange={setYear} />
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
      <Skeleton className="h-32" />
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
      <div className="cells sm:grid-cols-2 lg:grid-cols-4">
        {TOTALS.map(({ key, name, format }) => (
          <section key={key}>
            <h3 className="text-[14.5px] font-normal tracking-normal text-quiet">{name}</h3>
            <p className="text-[28px] leading-[1.35] font-semibold tracking-tight"><CountUp value={data.totals[key]} format={format} /></p>
            <p className="text-[13px] text-quiet">{compareWithLastYear(data, key, format)}</p>
          </section>
        ))}
      </div>

      <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
        <section className="card">
          <h2>{data.year ? `Revenue by month, ${data.year}` : 'Revenue by year'}</h2>
          <p className="mt-1 mb-3 text-quiet">
            Best {data.year ? 'month' : 'year'}: {best.name}, with {formatMoney(best.value)}
          </p>
          <TrendChart rows={trend} name="Revenue" format={formatMoney} isMoney />
        </section>
        <section className="card">
          <h2 className="mb-3.5">Top artists</h2>
          <BarList rows={artists} format={formatMoney} stacked />
        </section>
      </div>

      <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3.5">Revenue by genre</h2>
          <BarList rows={genres} format={formatMoney} />
        </section>
        <section className="card">
          <div className="mb-2.5 flex flex-wrap items-center justify-between gap-3">
            <h2>Where sales come from</h2>
            <Link to="/maps" className="btn btn-quiet">See the full map</Link>
          </div>
          <WorldMap countries={data.countries} />
        </section>
      </div>
    </>
  )
}
