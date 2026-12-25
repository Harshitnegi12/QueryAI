import { Link } from 'react-router'

export default function BentoLogo({ to = '/' }) {
  return (
    <Link to={to} className="bento-logo">
      <svg width="34" height="34" viewBox="0 0 34 34" aria-hidden="true">
        <rect width="34" height="34" rx="11" fill="var(--dark)" />
        <rect x="8" y="8" width="8" height="18" rx="3" fill="var(--hot)" />
        <rect x="19" y="8" width="7" height="7" rx="3" fill="#fff" />
        <rect x="19" y="18" width="7" height="8" rx="3" fill="#fff" />
      </svg>
      QueryAI
    </Link>
  )
}
