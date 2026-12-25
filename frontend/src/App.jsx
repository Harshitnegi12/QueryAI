import { lazy, Suspense, useEffect, useLayoutEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import AppLayout from './components/AppLayout.jsx'
import DesignBar from './components/DesignPicker.jsx'
import DesignPart from './components/DesignPart.jsx'
import Skeleton from './components/Skeleton.jsx'
import { ALL_PAGES } from './data/pages.js'
import NotFound from './pages/NotFound.jsx'

const Landing = lazy(() => import('./pages/Landing.jsx'))
const Login = lazy(() => import('./pages/Login.jsx'))
const RequestAccess = lazy(() => import('./pages/RequestAccess.jsx'))

const PAGE_FILES = {
  '/dashboard': () => import('./pages/Home.jsx'),
  '/chat': () => import('./pages/Chat.jsx'),
  '/studio': () => import('./pages/Studio.jsx'),
  '/explorer': () => import('./pages/Explorer.jsx'),
  '/maps': () => import('./pages/Maps.jsx'),
  '/reports': () => import('./pages/Reports.jsx'),
  '/history': () => import('./pages/History.jsx'),
  '/profile': () => import('./pages/Profile.jsx'),
  '/admin/employees': () => import('./pages/admin/Employees.jsx'),
  '/admin/activity': () => import('./pages/admin/ActivityLog.jsx'),
}
const PAGES = Object.fromEntries(Object.entries(PAGE_FILES).map(([path, load]) => [path, lazy(load)]))

/** Loads the other pages while the browser is free, so the menu opens them at once. */
function useEarlyLoading() {
  useEffect(() => {
    const whenFree = window.requestIdleCallback ?? ((load) => setTimeout(load, 1500))
    whenFree(() => Object.values(PAGE_FILES).forEach((load) => load().catch(() => {})))
  }, [])
}

function AppPage({ path }) {
  useEarlyLoading()
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <DesignPart name={path} fallback={PAGES[path]} />
    </Suspense>
  )
}

export default function App() {
  const { pathname } = useLocation()
  // Every page opens at its top.
  useLayoutEffect(() => {
    window.scrollTo({ top: 0, behavior: 'instant' })
  }, [pathname])

  return (
    <Suspense>
      <DesignBar />
      <Routes>
        <Route path="/" element={<DesignPart name="Landing" fallback={Landing} />} />
        <Route path="/login" element={<Login />} />
        <Route path="/request-access" element={<RequestAccess />} />
        <Route element={<AppLayout />}>
          {ALL_PAGES.map(({ path }) => (
            <Route key={path} path={path} element={<AppPage path={path} />} />
          ))}
        </Route>
        <Route path="*" element={<NotFound />} />
      </Routes>
    </Suspense>
  )
}
