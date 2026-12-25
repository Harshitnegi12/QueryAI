import { useState } from 'react'
import { Link } from 'react-router'
import { useAccessRequests } from '../../api/admin.js'
import Avatar from '../../components/Avatar.jsx'
import DatasetPicker from '../../components/DatasetPicker.jsx'
import HelpTips from '../../components/HelpTips.jsx'
import Icon from '../../components/Icon.jsx'
import MenuLinks from '../../components/MenuLinks.jsx'
import ModeButton from '../../components/ModeButton.jsx'
import TopRight from '../../components/TopRight.jsx'
import { useSearch } from '../../stores/searchStore.js'
import HelpAndMode, { useIsHelpOpen } from './HelpAndMode.jsx'
import SkyLogo from './SkyLogo.jsx'
import Waves from './Waves.jsx'

/** The frame of every page: a pale blue menu, then the page with a large heading. */
export default function Shell({ user, page, pageKey, children }) {
  const isHelpOpen = useIsHelpOpen()
  return (
    <div className="sky-shell">
      <Menu user={user} />
      <main key={pageKey} className="sky-main animate-page">
        <Waves kind="header" />
        <Header user={user} page={page} />
        {isHelpOpen && <HelpTips tips={page.help} />}
        {children}
      </main>
    </div>
  )
}

function Menu({ user }) {
  const [isOpen, setIsOpen] = useState(false)
  const close = () => setIsOpen(false)
  return (
    <nav aria-label="Main" className="sky-menu">
      <div className="flex items-center justify-between">
        <SkyLogo to="/dashboard" onClick={close} />
        <button type="button" className="sky-menu-button btn btn-primary" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
          {isOpen ? 'Close' : 'Menu'}
        </button>
      </div>
      <div className="sky-menu-links" data-open={isOpen}>
        <DatasetPicker />
        <MenuLinks user={user} onPick={close} />
        <div className="mt-auto pt-6">
          <ModeButton className="nav-item" />
        </div>
      </div>
      <Waves kind="menu" />
    </nav>
  )
}

function Header({ user, page }) {
  const openSearch = useSearch((state) => state.open)
  return (
    <header className="flex flex-wrap items-start justify-between gap-3">
      <div className="min-w-0 flex-1">
        <h1 className="text-[clamp(25px,3vw,32px)]">{page.name}</h1>
        <p className="mt-0.5 text-quiet">{page.about}</p>
      </div>
      <div className="flex flex-wrap items-center gap-3 max-lg:order-last max-lg:w-full">
        {/* On a wide screen Home shows this box in its right column. */}
        <HelpAndMode className={page.path === '/dashboard' ? 'sky-narrow-only' : ''} />
        <button type="button" className="sky-round" data-tour="search" aria-label="Quick search" title="Quick search, Ctrl K" onClick={openSearch}><Icon name="search" /></button>
        {user.role === 'admin' && <Bell />}
        <Link to="/profile" className="sky-round sky-me" aria-label={`Your profile, ${user.name}`}><Avatar user={user} className="size-full" /></Link>
      </div>
      <TopRight />
    </header>
  )
}

/** A red dot means that somebody waits for approval. */
function Bell() {
  const { data: requests = [] } = useAccessRequests()
  const label = requests.length ? `Access requests, ${requests.length} waiting` : 'Access requests, none waiting'
  return (
    <Link to="/admin/employees" className="sky-round" aria-label={label} title={label}>
      <Icon name="bell" />
      {requests.length > 0 && <span className="sky-dot" />}
    </Link>
  )
}
