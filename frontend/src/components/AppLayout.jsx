import { Navigate, Outlet, useLocation } from 'react-router'
import { useUser } from '../api/auth.js'
import { ALL_PAGES } from '../data/pages.js'
import { useActivityTracking } from '../hooks/useActivityTracking.js'
import { useDataset } from '../stores/datasetStore.js'
import DesignPart from './DesignPart.jsx'
import DetailPanel from './DetailPanel.jsx'
import ErrorCard from './ErrorCard.jsx'
import QuickSearch from './QuickSearch.jsx'
import Shell from './Shell.jsx'
import Skeleton from './Skeleton.jsx'
import Toast from './Toast.jsx'
import Welcome from './Welcome.jsx'

/** Checks the login first, then shows the page inside the chosen design. */
export default function AppLayout() {
  const { data: user, error, isPending, refetch } = useUser()
  const { pathname } = useLocation()

  if (isPending) return <Skeleton className="m-7 h-60" />
  if (error) return <div className="p-7"><ErrorCard error={error} onRetry={refetch} /></div>
  if (!user) return <Navigate to="/login" replace state={{ from: pathname }} />
  if (pathname.startsWith('/admin') && user.role !== 'admin') return <Navigate to="/dashboard" replace />
  return <Workspace user={user} />
}

function Workspace({ user }) {
  useActivityTracking()
  const { pathname } = useLocation()
  const dataset = useDataset()
  const page = ALL_PAGES.find((item) => item.path === pathname)

  return (
    <>
      {/* The page key starts the page afresh when the page or the database changes. */}
      <DesignPart name="Shell" fallback={Shell} user={user} page={page} pageKey={`${pathname} ${dataset.key}`}>
        <Outlet context={{ user }} />
      </DesignPart>
      <DetailPanel />
      <QuickSearch user={user} />
      <Welcome user={user} />
      <Toast />
    </>
  )
}
