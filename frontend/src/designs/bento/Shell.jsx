import { useState } from 'react'
import { Link, NavLink } from 'react-router'
import HelpTips from '../../components/HelpTips.jsx'
import Icon from '../../components/Icon.jsx'
import LogoutButton from '../../components/LogoutButton.jsx'
import ModeButton from '../../components/ModeButton.jsx'
import WaitingCount from '../../components/WaitingCount.jsx'
import { initials } from '../../data/format.js'
import { pagesFor } from '../../data/pages.js'
import { useSearch } from '../../stores/searchStore.js'
import BentoLogo from './BentoLogo.jsx'

/** On a phone these are always in reach at the bottom. "More" opens all pages. */
const PHONE_PAGES = ['/dashboard', '/chat', '/maps', '/reports']

/** The frame of every page: search and buttons on top, then all pages as tabs. */
export default function Shell({ user, page, pageKey, children }) {
  const [helpPage, setHelpPage] = useState(null)
  const isHelpOpen = helpPage === page.path
  return (
    <>
      <header className="bento-top">
        <div className="bento-top-row">
          <BentoLogo to="/dashboard" />
          <SearchField />
          <div className="flex gap-2">
            <button type="button" className="bento-round" aria-expanded={isHelpOpen} title="Help" onClick={() => setHelpPage(isHelpOpen ? null : page.path)}>
              <Icon name="help" /><span className="sr-only">Help</span>
            </button>
            <ModeButton className="bento-round" iconOnly />
            <Link to="/profile" className="bento-round bento-me" aria-label={`Your profile, ${user.name}`}>{initials(user.name)}</Link>
            <LogoutButton className="bento-round bento-wide-only" iconOnly />
          </div>
        </div>
        <Tabs user={user} />
      </header>
      <main key={pageKey} className="bento-main animate-page">
        {page.path !== '/dashboard' && (
          <div>
            <h1 className="text-[clamp(27px,3vw,34px)]">{page.name}</h1>
            <p className="mt-1 text-base text-quiet">{page.about}</p>
          </div>
        )}
        {isHelpOpen && <HelpTips tips={page.help} />}
        {children}
      </main>
    </>
  )
}

function SearchField() {
  const open = useSearch((state) => state.open)
  return (
    <button type="button" className="bento-find" data-tour="search" aria-label="Quick search" onClick={open}>
      <Icon name="search" size={18} />
      <span>Find a page, artist or question</span>
      <kbd>Ctrl K</kbd>
    </button>
  )
}

function Tabs({ user }) {
  const [isOpen, setIsOpen] = useState(false)
  const pages = pagesFor(user)
  const close = () => setIsOpen(false)
  return (
    <>
      <nav aria-label="Main" className="bento-tabs" data-open={isOpen}>
        {pages.map((page) => <Tab key={page.path} page={page} user={user} onClick={close} />)}
        <LogoutButton className="bento-tab bento-phone-only" />
      </nav>
      <nav aria-label="Main, phone" className="bento-bottom">
        {pages.filter(({ path }) => PHONE_PAGES.includes(path)).map((page) => <Tab key={page.path} page={page} user={user} onClick={close} />)}
        <button type="button" className="bento-tab" aria-expanded={isOpen} onClick={() => setIsOpen(!isOpen)}>
          <Icon name={isOpen ? 'close' : 'menu'} size={19} />
          {isOpen ? 'Close' : 'More'}
        </button>
      </nav>
    </>
  )
}

function Tab({ page: { path, short, name, icon }, user, onClick }) {
  return (
    <NavLink to={path} className="bento-tab" title={name} onClick={onClick}>
      <Icon name={icon} size={19} />
      {short}
      {path === '/admin/employees' && <WaitingCount user={user} />}
    </NavLink>
  )
}
