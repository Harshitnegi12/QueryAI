import { Link } from 'react-router'

export default function DeskLogo({ to = '/', markOnly = false }) {
  return (
    <Link to={to} className="inline-flex min-h-11 items-center gap-3 text-[19px] font-semibold">
      <svg width="32" height="32" viewBox="0 0 32 32" fill="none" stroke="var(--a1)" strokeWidth="2.5" aria-hidden="true">
        <path d="M3 3h26v26H3zM9 11l5 5-5 5M17 21h7" />
      </svg>
      <span className={markOnly ? 'sr-only' : ''}>QueryAI</span>
    </Link>
  )
}
