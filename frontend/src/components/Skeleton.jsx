/** A grey block shown while data is loading. */
export default function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-[14px] bg-raised ${className}`} aria-hidden="true" />
}
