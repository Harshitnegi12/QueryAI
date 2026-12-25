import { lazy, Suspense, useState } from 'react'
import { Link, useNavigate, useOutletContext } from 'react-router'
import { useDashboard, useProgress } from '../api/dashboard.js'
import BarList from '../components/BarList.jsx'
import BusyDays from '../components/home/BusyDays.jsx'
import FilterBar from '../components/home/FilterBar.jsx'
import Highlights from '../components/home/Highlights.jsx'
import LatestOrders from '../components/home/LatestOrders.jsx'
import NumberCards from '../components/home/NumberCards.jsx'
import TimeCard from '../components/home/TimeCard.jsx'
import TopProducts from '../components/home/TopProducts.jsx'
import ErrorCard from '../components/ErrorCard.jsx'
import Icon from '../components/Icon.jsx'
import Skeleton from '../components/Skeleton.jsx'
import { capitalise, formatShort } from '../data/format.js'
import { measureFormat, toBars } from '../data/sales.js'
import { useChat } from '../stores/chatStore.js'
import { useDataset } from '../stores/datasetStore.js'
import { useHome } from '../stores/homeStore.js'

const SalesMap = lazy(() => import('../components/maps/SalesMap.jsx'))

const HIDE_KEY = 'queryai-hide-get-started'
const IDEAS_SHOWN = 3
const CATEGORIES_SHOWN = 8
const PLACES_SHOWN = 5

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
  const { user } = useOutletContext()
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
      <h2 className="mb-3 text-[17px]">{greeting()}, {user.name.split(' ')[0]}. What would you like to know?</h2>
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

function greeting() {
  const hour = new Date().getHours()
  if (hour < 12) return 'Good morning'
  return hour < 17 ? 'Good afternoon' : 'Good evening'
}

function SalesOverview() {
  const filters = useHome((state) => state.filters)
  const { data, error, isPending, refetch } = useDashboard(filters)
  return (
    <>
      <FilterBar />
      {error && <ErrorCard error={error} onRetry={refetch} />}
      {isPending && <SalesSkeleton />}
      {data && !error && (data.totals.orders ? <SalesCards data={data} /> : <NothingSold />)}
    </>
  )
}

function SalesSkeleton() {
  return (
    <>
      <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
        {[1, 2, 3, 4].map((number) => <Skeleton key={number} className="h-36" />)}
      </div>
      <Skeleton className="h-80" />
    </>
  )
}

function NothingSold() {
  const clear = useHome((state) => state.clear)
  return (
    <section className="card py-14 text-center">
      <h2 className="text-xl">Nothing was sold for this choice</h2>
      <p className="mt-1.5 mb-4 text-quiet">Remove a filter, or pick another year.</p>
      <button type="button" className="btn btn-primary" onClick={clear}>Clear all filters</button>
    </section>
  )
}

function SalesCards({ data }) {
  const { filters, measure, toggle } = useHome()
  const { currency, words } = useDataset()
  // An average cannot be split into parts, so the lists show revenue then.
  const listMeasure = measure === 'average' ? 'revenue' : measure
  const format = (value) => formatShort(value, measureFormat(listMeasure, currency))

  return (
    <>
      <NumberCards data={data} />
      <div className="grid grid-cols-1 gap-[18px] xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
        <TimeCard data={data} />
        <section className="card">
          <h2 className="mb-2.5">{capitalise(words.category[1])}</h2>
          <BarList
            rows={toBars(data.categories, listMeasure).slice(0, CATEGORIES_SHOWN)}
            format={format}
            picked={filters.category}
            onPick={(name) => toggle('category', name)}
          />
        </section>
      </div>
      <Highlights data={data} />
      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-2">
        <div className="grid min-w-0 grid-cols-1 gap-[18px]">
          <TopProducts rows={data.products} measure={listMeasure} />
          <BusyDays rows={data.busy_days} />
        </div>
        <section className="card">
          <div className="mb-2 flex flex-wrap items-center justify-between gap-3">
            <h2>Where {words.order[1]} come from</h2>
            <Link to="/maps" className="btn-link">Open the map</Link>
          </div>
          <Suspense fallback={<Skeleton className="h-[380px]" />}>
            <SalesMap rows={data.places} measure={listMeasure} picked={filters.place} onPick={(name) => toggle('place', name)} isSmall />
          </Suspense>
          <div className="mt-3">
            <BarList
              rows={toBars(data.places, listMeasure).slice(0, PLACES_SHOWN)}
              format={format}
              picked={filters.place}
              onPick={(name) => toggle('place', name)}
            />
          </div>
        </section>
      </div>
      <LatestOrders orders={data.latest_orders} />
    </>
  )
}
