import { initials } from '../data/format.js'

/** The photo of an employee, or the first letters of the name. It fills the round shape around it. */
export default function Avatar({ user, className = '' }) {
  if (!user.photo_at) return <span className={`grid place-items-center ${className}`} aria-hidden="true">{initials(user.name)}</span>
  return (
    <img
      src={`/api/auth/photo/${user.id}?at=${encodeURIComponent(user.photo_at)}`}
      alt=""
      className={`rounded-full object-cover ${className}`}
    />
  )
}
