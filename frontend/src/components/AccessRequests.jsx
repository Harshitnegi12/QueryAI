import { useState } from 'react'
import { useAccessRequests, useDecideRequest } from '../api/admin.js'
import { errorMessage } from '../api/client.js'
import { formatDateTime } from '../data/format.js'
import { useToast } from '../stores/toastStore.js'

/** People waiting for an account. Hidden when nobody is waiting. */
export default function AccessRequests() {
  const { data: requests = [] } = useAccessRequests()
  const decide = useDecideRequest()
  const [rejecting, setRejecting] = useState(null)
  if (!requests.length && !decide.isError) return null

  const send = (id, name, decision) => {
    const done = decision === 'approve' ? `${name} can log in now` : `${name}'s request is rejected`
    decide.mutate({ id, decision }, { onSuccess: () => useToast.getState().say(done), onSettled: () => setRejecting(null) })
  }

  return (
    <section className="card border-accent">
      <h2>Waiting for your approval</h2>
      <p className="mt-1 text-[13px] text-quiet">Approve only people you know. They join as employees, never as admins.</p>
      {decide.isError && <p className="role-3 mt-3 font-medium text-role" role="alert">{errorMessage(decide.error)}</p>}
      <ul className="mt-2">
        {requests.map(({ id, name, email, created_at }) => (
          <li key={id} className="flex flex-wrap items-center justify-between gap-3 border-t border-line py-3 first:border-t-0">
            <div className="min-w-0">
              <strong className="font-medium">{name}</strong>
              <span className="block text-[13px] wrap-anywhere text-quiet">{email}, {formatDateTime(created_at)}</span>
            </div>
            {rejecting === id ? (
              <div className="flex flex-wrap items-center gap-2">
                <span className="font-medium">Reject {name}?</span>
                <button type="button" className="btn btn-danger" disabled={decide.isPending} onClick={() => send(id, name, 'reject')}>Yes, reject</button>
                <button type="button" className="btn btn-quiet" onClick={() => setRejecting(null)}>Keep</button>
              </div>
            ) : (
              <div className="flex gap-2">
                <button type="button" className="btn btn-primary" aria-label={`Approve ${name}`} disabled={decide.isPending} onClick={() => send(id, name, 'approve')}>Approve</button>
                <button type="button" className="btn btn-quiet" aria-label={`Reject ${name}`} onClick={() => setRejecting(id)}>Reject</button>
              </div>
            )}
          </li>
        ))}
      </ul>
    </section>
  )
}
