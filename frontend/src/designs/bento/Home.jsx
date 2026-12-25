import { Link, useOutletContext } from 'react-router'
import { useDashboard } from '../../api/dashboard.js'
import QuestionBox from '../../components/chat/QuestionBox.jsx'
import BusyDays from '../../components/home/BusyDays.jsx'
import FilterBar from '../../components/home/FilterBar.jsx'
import { PlacesCard } from '../../components/home/FilterLists.jsx'
import LatestOrders from '../../components/home/LatestOrders.jsx'
import PinnedAnswers from '../../components/home/PinnedAnswers.jsx'
import SalesData from '../../components/home/SalesData.jsx'
import Icon from '../../components/Icon.jsx'
import { greeting } from '../../data/format.js'
import { useAskInChat } from '../../hooks/useAskInChat.js'
import { useGetStarted } from '../../hooks/useGetStarted.js'
import { useDataset } from '../../stores/datasetStore.js'
import { useHome } from '../../stores/homeStore.js'
import { ArtistsTile, GenresTile, InsightsTile, MonthsTile, NumberTiles } from './Tiles.jsx'

const IDEAS_SHOWN = 3

export default function Home() {
  const { data } = useDashboard(useHome((state) => state.filters))
  return (
    <>
      <div className="bento-grid">
        <AskTile />
        <div className="bento-5 bento-numbers-box">{data?.totals.orders > 0 && <NumberTiles data={data} />}</div>
      </div>
      <GetStarted />
      <FilterBar />
      <SalesData>{(sales) => <SalesTiles data={sales} />}</SalesData>
      <PinnedAnswers />
    </>
  )
}

function AskTile() {
  const { user } = useOutletContext()
  const { ideas } = useDataset()
  const ask = useAskInChat()
  return (
    <section className="card bento-dark bento-ask bento-7">
      <div>
        <p className="text-base">{greeting(user)}</p>
        <h1>What do you want to know?</h1>
      </div>
      <QuestionBox onAsk={ask} />
      <div className="flex flex-wrap gap-2">
        {ideas.slice(0, IDEAS_SHOWN).map(({ question }) => (
          <button key={question} type="button" className="bento-idea" onClick={() => ask(question)}>{question}</button>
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
    <section className="flex flex-wrap items-center gap-x-3 gap-y-2 px-2">
      <h2 className="mr-2 text-[15px]">Get started, {doneCount} of {steps.length}</h2>
      {steps.map(({ name, path, icon, done }) => (
        <Link key={path} to={path} className="bento-step">
          <Icon name={done ? 'check' : icon} size={18} />
          {name}
          {done && <span className="sr-only">(done)</span>}
        </Link>
      ))}
      <button type="button" className="btn-link px-1" onClick={hide}>Hide</button>
    </section>
  )
}

function SalesTiles({ data }) {
  return (
    <div className="bento-grid">
      <MonthsTile data={data} />
      <GenresTile data={data} />
      <ArtistsTile data={data} />
      <div className="bento-7"><PlacesCard data={data} mapOnly /></div>
      <InsightsTile data={data} />
      <div className="bento-7"><BusyDays rows={data.busy_days} /></div>
      <div className="bento-12"><LatestOrders orders={data.latest_orders} /></div>
    </div>
  )
}
