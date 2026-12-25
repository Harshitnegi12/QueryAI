/** A grey block shown while data is loading. */
export default function Skeleton({ className = '' }) {
  return <div className={`animate-pulse rounded-[10px] bg-raised ${className}`} aria-hidden="true" />
}
