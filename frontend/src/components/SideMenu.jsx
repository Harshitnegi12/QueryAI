import { useState } from 'react'
import { NavLink } from 'react-router'
import { initials } from '../data/format.js'
import { PROFILE_PAGE } from '../data/pages.js'
import DatasetPicker from './DatasetPicker.jsx'
import Logo from './Logo.jsx'
import LogoutButton from './LogoutButton.jsx'
import MenuLinks from './MenuLinks.jsx'

/** Left menu on a laptop, top bar with a Menu button on a phone. */
export default function SideMenu({ user }) {
  const [isOpen, setIsOpen] = useState(false)
  const close = () => setIsOpen(false)

  return (
    <nav
      aria-label="Main"
      className="sticky top-0 z-20 flex max-h-dvh flex-col gap-0.5 overflow-y-auto border-b border-line bg-side px-3.5 py-2.5 text-side-ink lg:h-screen lg:border-r lg:border-b-0 lg:p-3"
    >
      <div className="flex items-center justify-between">
        <div className="px-2.5"><Logo to="/dashboard" onClick={close} /></div>
        <button
          type="button"
          className="btn bg-side-active text-side-active-ink lg:hidden"
          aria-expanded={isOpen}
          onClick={() => setIsOpen(!isOpen)}
        >
          {isOpen ? 'Close' : 'Menu'}
        </button>
      </div>

      <div className={`${isOpen ? 'flex' : 'hidden'} flex-1 flex-col gap-0.5 lg:flex`}>
        <DatasetPicker />
        <MenuLinks user={user} onPick={close} />
        <div className="mt-auto pt-2">
          <NavLink to={PROFILE_PAGE.path} onClick={close} className="nav-item">
            <span className="grid size-[30px] shrink-0 place-items-center rounded-full bg-side-active text-xs font-semibold text-side-active-ink">
              {initials(user.name)}
            </span>
            <span className="truncate">{user.name}</span>
          </NavLink>
          <LogoutButton />
        </div>
      </div>
    </nav>
  )
}
