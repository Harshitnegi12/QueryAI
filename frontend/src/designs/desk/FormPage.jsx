import { lazy, Suspense } from 'react'
import TopRight from '../../components/TopRight.jsx'
import { useWidth } from '../../hooks/useWidth.js'
import DeskLogo from './DeskLogo.jsx'

const RevenueMap = lazy(() => import('./RevenueMap.jsx'))

/** Login and Sign up: the form on the left, the revenue map on the right. */
export default function FormPage({ children }) {
  // A phone hides this side, so it does not load the map.
  const [side, sideWidth] = useWidth()
  return (
    <div className="desk-door">
      <div className="desk-form">
        <header className="flex items-center justify-between">
          <DeskLogo />
          <div className="page-corner"><TopRight /></div>
        </header>
        <main className="flex flex-1">{children}</main>
        <p className="text-[13px] text-quiet">QueryAI is a final-year project at KCC ITM.</p>
      </div>
      <aside ref={side} className="desk-sea">
        <div className="px-9 lg:pt-14">
          <h2 className="text-2xl">Revenue by country, 2025</h2>
          <p className="mt-1">Light yellow means a little, red means the most.</p>
        </div>
        <div>{sideWidth > 0 && <Suspense><RevenueMap /></Suspense>}</div>
        <p className="px-9 text-[17px] font-medium">The USA brought the most in 2025, with $85.14.</p>
      </aside>
    </div>
  )
}
