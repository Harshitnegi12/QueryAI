import { Link } from 'react-router'
import { useDashboard } from '../../api/dashboard.js'
import QuestionBox from '../../components/chat/QuestionBox.jsx'
import BusyDays from '../../components/home/BusyDays.jsx'
import FilterBar from '../../components/home/FilterBar.jsx'
import { CategoriesCard, PlacesCard, useListMeasure } from '../../components/home/FilterLists.jsx'
import LatestOrders from '../../components/home/LatestOrders.jsx'
import PinnedAnswers from '../../components/home/PinnedAnswers.jsx'
import SalesData from '../../components/home/SalesData.jsx'
import TimeCard from '../../components/home/TimeCard.jsx'
import TopProducts from '../../components/home/TopProducts.jsx'
import Icon from '../../components/Icon.jsx'
import { useAskInChat } from '../../hooks/useAskInChat.js'
import { useGetStarted } from '../../hooks/useGetStarted.js'
import { useDataset } from '../../stores/datasetStore.js'
import { useHome } from '../../stores/homeStore.js'
import HelpAndMode from './HelpAndMode.jsx'
import Insights from './Insights.jsx'
import TintCards from './TintCards.jsx'

const IDEA_ICONS = ['trophy', 'pin', 'calendar']
const STEP_TINTS = ['blue', 'violet', 'green']

export default function Home() {
  const { data } = useDashboard(useHome((state) => state.filters))
  const hasSales = data?.totals.orders > 0
  return (
    <div className="sky-home">
      <div className="sky-column">
        <AskBox />
        <GetStarted />
        <section className="card flex flex-col gap-4">
          <FilterBar />
          {hasSales && <TintCards data={data} />}
        </section>
        <SalesData>{(sales) => <SalesCards data={sales} />}</SalesData>
        <PinnedAnswers />
      </div>
      <div className="sky-column">
        <HelpAndMode className="sky-wide-only" />
        {hasSales && <Insights data={data} />}
      </div>
    </div>
  )
}

function AskBox() {
  const { ideas } = useDataset()
  const ask = useAskInChat()
  return (
    <section className="sky-ask">
      <div className="sky-ask-line">
        <span className="text-accent"><Icon name="sparkle" size={26} strokeWidth={1.8} /></span>
        <QuestionBox onAsk={ask} className="flex-1" />
      </div>
      <div className="sky-ideas">
        <span className="font-medium">Try:</span>
        {IDEA_ICONS.map((icon, index) => (
          <button key={icon} type="button" onClick={() => ask(ideas[index].question)}>
            <Icon name={icon} size={19} />
            {ideas[index].question}
          </button>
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
    <section className="sky-steps" aria-label="Get started">
      <div className="sky-step">
        <span className="sky-icon sky-blue"><Icon name="bolt" /></span>
        <div className="flex-1">
          Get started <span className="text-quiet">{doneCount} of {steps.length}</span>
          <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-raised">
            <div className="h-full rounded-full bg-(image:--button)" style={{ width: `${(doneCount / steps.length) * 100}%` }} />
          </div>
        </div>
      </div>
      {steps.map(({ name, path, icon, done }, index) => (
        <Link key={path} to={path} className="sky-step">
          <span className={`sky-icon sky-${STEP_TINTS[index]}`}><Icon name={done ? 'check' : icon} /></span>
          {name}
          {done && <span className="sr-only">(done)</span>}
        </Link>
      ))}
      <button type="button" className="btn-link px-1" onClick={hide}>Hide</button>
    </section>
  )
}

function SalesCards({ data }) {
  const listMeasure = useListMeasure()
  return (
    <>
      <div className="sky-main-pair">
        <TimeCard data={data} isSoft />
        <TopProducts rows={data.products} measure={listMeasure} />
      </div>
      <div className="sky-even-pair">
        <CategoriesCard data={data} />
        <PlacesCard data={data} />
      </div>
      <BusyDays rows={data.busy_days} />
      <LatestOrders orders={data.latest_orders} />
    </>
  )
}
