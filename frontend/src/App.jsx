import { MotionConfig } from 'framer-motion'
import { lazy, Suspense, useLayoutEffect } from 'react'
import { Route, Routes, useLocation } from 'react-router'
import AppLayout from './components/AppLayout.jsx'
import Skeleton from './components/Skeleton.jsx'
import { ALL_PAGES } from './data/pages.js'
import NotFound from './pages/NotFound.jsx'

const Landing = lazy(() => import('./pages/Landing.jsx'))
const Login = lazy(() => import('./pages/Login.jsx'))

/** Each page is loaded when it is first opened. */
const PAGES = {
  '/dashboard': lazy(() => import('./pages/Home.jsx')),
  '/chat': lazy(() => import('./pages/Chat.jsx')),
  '/studio': lazy(() => import('./pages/Studio.jsx')),
  '/explorer': lazy(() => import('./pages/Explorer.jsx')),
  '/maps': lazy(() => import('./pages/Maps.jsx')),
  '/reports': lazy(() => import('./pages/Reports.jsx')),
  '/history': lazy(() => import('./pages/History.jsx')),
  '/profile': lazy(() => import('./pages/Profile.jsx')),
  '/admin/employees': lazy(() => import('./pages/admin/Employees.jsx')),
  '/admin/activity': lazy(() => import('./pages/admin/ActivityLog.jsx')),
}

function AppPage({ path }) {
  const Page = PAGES[path]
  return (
    <Suspense fallback={<Skeleton className="h-80" />}>
      <Page />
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
    <MotionConfig reducedMotion="user">
      <Suspense>
        <Routes>
          <Route path="/" element={<Landing />} />
          <Route path="/login" element={<Login />} />
          <Route element={<AppLayout />}>
            {ALL_PAGES.map(({ path }) => (
              <Route key={path} path={path} element={<AppPage path={path} />} />
            ))}
          </Route>
          <Route path="*" element={<NotFound />} />
        </Routes>
      </Suspense>
    </MotionConfig>
  )
}
