import { useState } from 'react'
import { NavLink, useNavigate } from 'react-router'
import { useLogout } from '../api/auth.js'
import { MENU, PROFILE_PAGE } from '../data/pages.js'
import DatasetPicker from './DatasetPicker.jsx'
import Icon from './Icon.jsx'
import Logo from './Logo.jsx'

const initials = (name) => name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()

/** Left menu on a laptop, top bar with a Menu button on a phone. */
export default function SideMenu({ user }) {
  const [isOpen, setIsOpen] = useState(false)
  const navigate = useNavigate()
  const logout = useLogout()
  const close = () => setIsOpen(false)
  const groups = MENU.filter((group) => !group.adminOnly || user.role === 'admin')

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
        {groups.map((group) => (
          <div key={group.title}>
            <h2 className="px-3 pt-2.5 pb-1 text-[13px] tracking-normal text-quiet">{group.title}</h2>
            {group.pages.map(({ path, name, icon }) => (
              <NavLink key={path} to={path} onClick={close} className="nav-item">
                <Icon name={icon} />
                {name}
              </NavLink>
            ))}
          </div>
        ))}

        <div className="mt-auto pt-2">
          <NavLink to={PROFILE_PAGE.path} onClick={close} className="nav-item">
            <span className="grid size-[30px] shrink-0 place-items-center rounded-full bg-side-active text-xs font-semibold text-side-active-ink">
              {initials(user.name)}
            </span>
            <span className="truncate">{user.name}</span>
          </NavLink>
          <button
            type="button"
            className="nav-item"
            disabled={logout.isPending}
            onClick={() => logout.mutate(undefined, { onSuccess: () => navigate('/') })}
          >
            <Icon name="logout" />
            {logout.isError ? 'Try log out again' : 'Log out'}
          </button>
        </div>
      </div>
    </nav>
  )
}
