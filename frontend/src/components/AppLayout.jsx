import { useState } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router'
import { useUser } from '../api/auth.js'
import { ALL_PAGES } from '../data/pages.js'
import { useActivityTracking } from '../hooks/useActivityTracking.js'
import { useDataset } from '../stores/datasetStore.js'
import DetailPanel from './DetailPanel.jsx'
import ErrorCard from './ErrorCard.jsx'
import Icon from './Icon.jsx'
import ModeButton from './ModeButton.jsx'
import SideMenu from './SideMenu.jsx'
import Skeleton from './Skeleton.jsx'
import Toast from './Toast.jsx'

/** Checks the login first, then shows the menu around every app page. */
export default function AppLayout() {
  const { data: user, error, isPending, refetch } = useUser()
  const { pathname } = useLocation()

  if (isPending) return <Skeleton className="m-7 h-60" />
  if (error) return <div className="p-7"><ErrorCard error={error} onRetry={refetch} /></div>
  if (!user) return <Navigate to="/login" replace state={{ from: pathname }} />
  if (pathname.startsWith('/admin') && user.role !== 'admin') return <Navigate to="/dashboard" replace />
  return <Shell user={user} />
}

function Shell({ user }) {
  useActivityTracking()
  const { pathname } = useLocation()
  const dataset = useDataset()
  const page = ALL_PAGES.find((item) => item.path === pathname)

  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[228px_minmax(0,1fr)]">
      <SideMenu user={user} />
      {/* The key starts the page afresh when the page or the database changes. */}
      <main key={`${pathname} ${dataset.key}`} className="flex min-w-0 animate-page flex-col gap-[18px] px-4 pt-[18px] pb-10 lg:px-7 lg:pt-6">
        <PageHeader page={page} />
        <Outlet context={{ user }} />
      </main>
      <DetailPanel />
      <Toast />
    </div>
  )
}

function PageHeader({ page }) {
  const [helpOpen, setHelpOpen] = useState(false)
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div>
          <h1 className="text-[25px]">{page.name}</h1>
          <p className="mt-0.5 text-quiet">{page.about}</p>
        </div>
        <div className="flex gap-3">
          {page.help.length > 0 && (
            <button type="button" className="btn btn-quiet" aria-expanded={helpOpen} onClick={() => setHelpOpen(!helpOpen)}>
              <Icon name="help" />
              {helpOpen ? 'Close help' : 'Help'}
            </button>
          )}
          <ModeButton />
        </div>
      </header>
      {helpOpen && (
        <ol className="cells md:grid-cols-3">
          {page.help.map((tip, index) => (
            <li key={tip} className="flex gap-3.5">
              <strong className="text-xl leading-tight font-semibold text-accent">{index + 1}</strong>
              {tip}
            </li>
          ))}
        </ol>
      )}
    </>
  )
}
