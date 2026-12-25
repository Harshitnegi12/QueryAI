import { NavLink } from 'react-router'
import { MENU } from '../data/pages.js'
import Icon from './Icon.jsx'
import WaitingCount from './WaitingCount.jsx'

/** Links to every page this person may open, in groups. */
export default function MenuLinks({ user, onPick }) {
  const groups = MENU.filter((group) => !group.adminOnly || user.role === 'admin')
  return groups.map((group) => (
    <div key={group.title}>
      <h2 className="menu-title px-3 pt-2.5 pb-1 text-[13px] tracking-normal text-quiet">{group.title}</h2>
      {group.pages.map(({ path, name, icon }) => (
        <NavLink key={path} to={path} onClick={onPick} className="nav-item">
          <Icon name={icon} />
          {name}
          {path === '/admin/employees' && <WaitingCount user={user} />}
        </NavLink>
      ))}
    </div>
  ))
}
