import { useState } from 'react'
import { useSearch } from '../stores/searchStore.js'
import HelpTips from './HelpTips.jsx'
import Icon from './Icon.jsx'
import ModeButton from './ModeButton.jsx'
import SideMenu from './SideMenu.jsx'
import TopRight from './TopRight.jsx'

/** The first design's frame: the menu on the left, then the page with its heading. */
export default function Shell({ user, page, pageKey, children }) {
  return (
    <div className="min-h-screen lg:grid lg:grid-cols-[228px_minmax(0,1fr)]">
      <SideMenu user={user} />
      <main key={pageKey} className="flex min-w-0 animate-page flex-col gap-[18px] px-4 pt-[18px] pb-10 lg:px-7 lg:pt-6">
        <PageHeader page={page} />
        {children}
      </main>
    </div>
  )
}

function PageHeader({ page }) {
  const [helpOpen, setHelpOpen] = useState(false)
  const openSearch = useSearch((state) => state.open)
  return (
    <>
      <header className="flex flex-wrap items-center justify-between gap-3">
        <div className="min-w-0 flex-1">
          <h1 className="text-[25px]">{page.name}</h1>
          <p className="mt-0.5 text-quiet">{page.about}</p>
        </div>
        <div className="flex flex-wrap gap-2 max-xl:order-last max-xl:w-full">
          <button type="button" className="btn btn-quiet" data-tour="search" title="Ctrl K" onClick={openSearch}><Icon name="search" />Search</button>
          <button type="button" className="btn btn-quiet" aria-expanded={helpOpen} onClick={() => setHelpOpen(!helpOpen)}>
            <Icon name="help" />
            {helpOpen ? 'Close help' : 'Help'}
          </button>
          <ModeButton />
        </div>
        <TopRight />
      </header>
      {helpOpen && <HelpTips tips={page.help} />}
    </>
  )
}
