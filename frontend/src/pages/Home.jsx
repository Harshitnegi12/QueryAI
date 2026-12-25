import { Link, useOutletContext } from 'react-router'
import QuestionBox from '../components/chat/QuestionBox.jsx'
import BusyDays from '../components/home/BusyDays.jsx'
import FilterBar from '../components/home/FilterBar.jsx'
import { CategoriesCard, PlacesCard, useListMeasure } from '../components/home/FilterLists.jsx'
import Highlights from '../components/home/Highlights.jsx'
import LatestOrders from '../components/home/LatestOrders.jsx'
import NumberCards from '../components/home/NumberCards.jsx'
import PinnedAnswers from '../components/home/PinnedAnswers.jsx'
import SalesData from '../components/home/SalesData.jsx'
import TimeCard from '../components/home/TimeCard.jsx'
import TopProducts from '../components/home/TopProducts.jsx'
import Icon from '../components/Icon.jsx'
import { useAskInChat } from '../hooks/useAskInChat.js'
import { useGetStarted } from '../hooks/useGetStarted.js'
import { useDataset } from '../stores/datasetStore.js'

const IDEAS_SHOWN = 3

export default function Home() {
  return (
    <>
      <AskBox />
      <GetStarted />
      <FilterBar />
      <SalesData>{(data) => <SalesCards data={data} />}</SalesData>
      <PinnedAnswers />
    </>
  )
}

function AskBox() {
  const { user } = useOutletContext()
  const { ideas } = useDataset()
  const ask = useAskInChat()
  return (
    <section className="card pb-2.5">
      <h2 className="mb-3 text-[17px]">{greeting()}, {user.name.split(' ')[0]}. What would you like to know?</h2>
      <QuestionBox onAsk={ask} />
      <div className="mt-2 flex flex-wrap items-center gap-x-[22px]">
        <span className="text-quiet">Try</span>
        {ideas.slice(0, IDEAS_SHOWN).map(({ question }) => (
          <button key={question} type="button" className="btn-link" onClick={() => ask(question)}>{question}</button>
        ))}
      </div>
    </section>
  )
}

function GetStarted() {
  const started = useGetStarted()
  if (!started) return null
  const { steps, doneCount, hide } = started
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

function SalesCards({ data }) {
  const listMeasure = useListMeasure()
  return (
    <>
      <NumberCards data={data} />
      <div className="grid grid-cols-1 gap-[18px] xl:grid-cols-[minmax(0,1.7fr)_minmax(280px,1fr)]">
        <TimeCard data={data} />
        <CategoriesCard data={data} />
      </div>
      <Highlights data={data} />
      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-2">
        <div className="grid min-w-0 grid-cols-1 gap-[18px]">
          <TopProducts rows={data.products} measure={listMeasure} />
          <BusyDays rows={data.busy_days} />
        </div>
        <PlacesCard data={data} />
      </div>
      <LatestOrders orders={data.latest_orders} />
    </>
  )
}
