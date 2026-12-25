import { Link } from 'react-router'

export default function Logo({ to = '/', onClick }) {
  return (
    <Link to={to} onClick={onClick} className="flex min-h-11 items-center gap-2.5 text-lg font-semibold text-ink">
      <svg width="26" height="26" viewBox="0 0 30 30" aria-hidden="true">
        <rect width="30" height="30" rx="6" fill="var(--a1)" />
        <path d="M8 10h9M8 15h14M8 20h6" stroke="var(--on)" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="21" cy="20" r="2.6" fill="var(--on)" />
      </svg>
      QueryAI
    </Link>
  )
}
