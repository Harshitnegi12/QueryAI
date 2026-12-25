import { Link, useLocation } from 'react-router'
import { useUser } from '../api/auth.js'
import Icon from './Icon.jsx'
import LogoutButton from './LogoutButton.jsx'
import ModeButton from './ModeButton.jsx'
import ThemeChoices from './ThemeChoices.jsx'

/** The top right corner of every page: Themes, then Log in and Sign up, or Log out. */
export default function TopRight() {
  const { data: user } = useUser()
  const { pathname } = useLocation()
  return (
    <div className="top-right">
      <ThemesMenu />
      {user ? (
        <>
          {pathname === '/' && <Link to="/dashboard" className="btn btn-primary">Open app</Link>}
          <LogoutButton className="btn btn-quiet top-right-logout" />
        </>
      ) : (
        <>
          <Link to="/login" className="btn btn-quiet">Log in</Link>
          <Link to="/request-access" className="btn btn-primary">Sign up</Link>
        </>
      )}
    </div>
  )
}

/** The browser closes the menu by itself on Escape or a click outside it. */
function ThemesMenu() {
  return (
    <>
      <button type="button" className="btn btn-quiet themes-button" popoverTarget="themes-menu">
        <Icon name="palette" />
        Themes
      </button>
      <div id="themes-menu" popover="auto" className="themes-menu">
        <ThemeChoices className="flex flex-col gap-1" />
        <ModeButton className="theme-choice mt-1 border-t border-line" />
      </div>
    </>
  )
}
