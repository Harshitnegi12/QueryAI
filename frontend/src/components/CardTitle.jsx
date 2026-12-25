import Icon from './Icon.jsx'

/** The title of a card. Designs can show the icon and colour it by `role`, 1 to 4. */
export default function CardTitle({ icon, role = 1, children }) {
  return (
    <div className="flex min-w-0 items-center gap-3">
      <span className={`title-icon role-${role}`}><Icon name={icon} /></span>
      <h2>{children}</h2>
    </div>
  )
}
