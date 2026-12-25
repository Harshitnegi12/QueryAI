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
import { formatColumn, formatCount, formatPeriod, MONEY } from '../data/format.js'
import { useChat } from '../stores/chatStore.js'
import { useDataset } from '../stores/datasetStore.js'

const HIDE_KEY = 'queryai-hide-get-started'
const IDEAS_SHOWN = 3
const PLACES_SHOWN = 6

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
  const { ideas, placeholder } = useDataset()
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
          placeholder={placeholder}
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
        {ideas.slice(0, IDEAS_SHOWN).map(({ question: idea }) => (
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
  const { years } = useDataset()
  const [year, setYear] = useState(years.at(-1))
  const { data, error, isPending, refetch } = useDashboard(year)

  return (
    <>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2 className="text-[17px]">Sales overview</h2>
        <Segments label="Year" options={[...years.map((value) => ({ value, name: String(value) })), { value: null, name: 'All years' }]} value={year} onChange={setYear} />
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

function compareWithLastYear({ year, totals, previous_totals: previous }, key, format, years) {
  if (!year) return `${years[0]} to ${years.at(-1)}`
  if (!previous) return 'First year of data'
  const change = totals[key] - previous[key]
  if (change === 0) return `Same as ${year - 1}`
  return `${format(Math.abs(change))} ${change > 0 ? 'more' : 'less'} than ${year - 1}`
}

const toBars = (rows, name = 'name') => rows.map((row) => ({ name: row[name], value: row.revenue }))

function SalesCards({ data }) {
  const { currency, years } = useDataset()
  const money = MONEY[currency]
  const trend = data.trend.map((row) => ({ name: formatPeriod(row.period), value: row.revenue }))
  const best = trend.reduce((top, row) => (row.value > top.value ? row : top))
  const [top, groups] = data.top_lists

  return (
    <>
      <div className="cells sm:grid-cols-2 lg:grid-cols-4">
        {Object.entries(data.totals).map(([key, value]) => {
          const format = key === 'revenue' ? money : formatCount
          return (
            <section key={key}>
              <h3 className="text-[14.5px] font-normal tracking-normal text-quiet">{formatColumn(key)}</h3>
              <p className="text-[28px] leading-[1.35] font-semibold tracking-tight"><CountUp value={value} format={format} /></p>
              <p className="text-[13px] text-quiet">{compareWithLastYear(data, key, format, years)}</p>
            </section>
          )
        })}
      </div>

      <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
        <section className="card">
          <h2>{data.year ? `Revenue by month, ${data.year}` : 'Revenue by year'}</h2>
          <p className="mt-1 mb-3 text-quiet">
            Best {data.year ? 'month' : 'year'}: {best.name}, with {money(best.value)}
          </p>
          <TrendChart rows={trend} name="Revenue" format={currency} />
        </section>
        <section className="card">
          <h2 className="mb-3.5">{top.title}</h2>
          <BarList rows={toBars(top.rows)} format={money} stacked />
        </section>
      </div>

      <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-2">
        <section className="card">
          <h2 className="mb-3.5">{groups.title}</h2>
          <BarList rows={toBars(groups.rows)} format={money} />
        </section>
        <section className="card">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <h2>Where sales come from</h2>
            <Link to="/maps" className="btn-link">See the map</Link>
          </div>
          <BarList rows={toBars(data.places.slice(0, PLACES_SHOWN), 'place')} format={money} />
        </section>
      </div>
    </>
  )
}
