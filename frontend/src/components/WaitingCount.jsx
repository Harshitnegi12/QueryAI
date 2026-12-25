import { useAccessRequests } from '../api/admin.js'

/** How many people wait for approval, as a small badge for the menu. Empty when nobody waits. */
export default function WaitingCount({ user }) {
  const { data: requests = [] } = useAccessRequests({ enabled: user.role === 'admin' })
  if (!requests.length) return null
  return (
    <span className="ml-auto grid h-[22px] min-w-[22px] place-items-center rounded-full bg-accent px-1.5 text-xs font-semibold text-on-accent">
      {requests.length}
      <span className="sr-only"> waiting for approval</span>
    </span>
  )
}
