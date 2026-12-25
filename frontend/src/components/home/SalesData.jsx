import { useDashboard } from '../../api/dashboard.js'
import { useHome } from '../../stores/homeStore.js'
import ErrorCard from '../ErrorCard.jsx'
import Skeleton from '../Skeleton.jsx'

/** Loads the sales for the picked filters and gives them to `children`, a function. */
export default function SalesData({ children }) {
  const filters = useHome((state) => state.filters)
  const { data, error, isPending, refetch } = useDashboard(filters)
  if (isPending) return <SalesSkeleton />
  if (error) return <ErrorCard error={error} onRetry={refetch} />
  return data.totals.orders ? children(data) : <NothingSold />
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
