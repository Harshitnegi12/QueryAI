import { Link } from 'react-router'

export default function Logo() {
  return (
    <Link to="/" className="flex min-h-11 items-center gap-2.5 font-display text-[22px] font-bold">
      <svg width="30" height="30" viewBox="0 0 30 30" aria-hidden="true">
        <rect width="30" height="30" rx="9" fill="var(--a1)" />
        <path d="M8 10h9M8 15h14M8 20h6" stroke="var(--on)" strokeWidth="2.6" strokeLinecap="round" />
        <circle cx="21" cy="20" r="2.6" fill="var(--on)" />
      </svg>
      QueryAI
    </Link>
  )
}
