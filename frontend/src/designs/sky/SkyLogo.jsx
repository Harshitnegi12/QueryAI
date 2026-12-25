import { Link } from 'react-router'

export default function SkyLogo({ to = '/', onClick }) {
  return (
    <Link to={to} onClick={onClick} className="flex min-h-12 items-center gap-[11px] max-sm:gap-2 text-ink">
      <svg width="38" height="38" viewBox="0 0 40 40" className="shrink-0 max-sm:size-8" aria-hidden="true">
        <rect x="1" y="20" width="11" height="19" rx="4" fill="#4f8df9" />
        <rect x="14" y="11" width="11" height="28" rx="4" fill="#2f6cf0" />
        <rect x="27" y="2" width="12" height="37" rx="4" fill="#2450d8" />
      </svg>
      <span className="leading-tight">
        <span className="block text-[21px] font-bold tracking-tight">QueryAI</span>
        <span className="block text-[11.5px] whitespace-nowrap text-accent max-sm:hidden">Ask · Explore · Discover</span>
      </span>
    </Link>
  )
}
