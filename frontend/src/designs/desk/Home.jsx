import { useDashboard } from '../../api/dashboard.js'
import QuestionBox from '../../components/chat/QuestionBox.jsx'
import BusyDays from '../../components/home/BusyDays.jsx'
import CompareButton from '../../components/home/CompareButton.jsx'
import FilterBar from '../../components/home/FilterBar.jsx'
import { CategoriesCard, PlacesCard, PlacesList, useListMeasure } from '../../components/home/FilterLists.jsx'
import LatestOrders from '../../components/home/LatestOrders.jsx'
import PinnedAnswers from '../../components/home/PinnedAnswers.jsx'
import SalesData from '../../components/home/SalesData.jsx'
import TopProducts from '../../components/home/TopProducts.jsx'
import { useAskInChat } from '../../hooks/useAskInChat.js'
import { useHome } from '../../stores/homeStore.js'
import { InsightLine, NumberStrip, TimePanel } from './Panels.jsx'

const ARTISTS_SHOWN = 8

export default function Home() {
  const ask = useAskInChat()
  const { data } = useDashboard(useHome((state) => state.filters))
  return (
    <>
      <QuestionBox onAsk={ask} className="desk-narrow-only" />
      <div className="desk-filters">
        <FilterBar />
        {data && <CompareButton data={data} />}
      </div>
      <SalesData>{(sales) => <SalesPanels data={sales} />}</SalesData>
      <PinnedAnswers />
    </>
  )
}

function SalesPanels({ data }) {
  const listMeasure = useListMeasure()
  return (
    <>
      <NumberStrip data={data} />
      <InsightLine data={data} />
      <TimePanel data={data} />
      <div className="desk-three">
        <TopProducts rows={data.products} measure={listMeasure} shown={ARTISTS_SHOWN} />
        <CategoriesCard data={data} />
        <PlacesList data={data} />
      </div>
      <div className="desk-two">
        <PlacesCard data={data} mapOnly />
        <BusyDays rows={data.busy_days} />
      </div>
      <LatestOrders orders={data.latest_orders} />
    </>
  )
}
