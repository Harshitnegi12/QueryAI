import { errorMessage } from '../api/client.js'

export default function ErrorCard({ error, onRetry }) {
  return (
    <div className="card role-3 flex flex-wrap items-center justify-between gap-3" role="alert">
      <p>{errorMessage(error)}</p>
      <button type="button" className="btn btn-quiet" onClick={onRetry}>Try again</button>
    </div>
  )
}
