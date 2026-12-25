import { useState } from 'react'
import { Link, NavLink, useNavigate } from 'react-router'
import { useLogout } from '../api/auth.js'
import { MENU, PROFILE_PAGE } from '../data/pages.js'
import Icon from './Icon.jsx'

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
      className="flex flex-col gap-0.5 bg-side px-3.5 py-2.5 text-side-ink lg:sticky lg:top-0 lg:h-screen lg:overflow-y-auto lg:p-3"
    >
      <div className="flex items-center justify-between">
        <Link to="/dashboard" onClick={close} className="flex min-h-12 items-center px-3 font-display text-2xl font-bold">
          QueryAI
        </Link>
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
        {groups.map((group) => (
          <div key={group.title}>
            <h2 className="px-3 pt-2 pb-0.5 font-sans text-[13px] font-semibold tracking-normal opacity-80">{group.title}</h2>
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
            <span className="grid size-[30px] shrink-0 place-items-center rounded-full bg-side-active text-xs font-bold text-side-active-ink">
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
