import SqlLines from '../SqlLines.jsx'
import WorkSteps from './WorkSteps.jsx'

/** Shown while the AI works: the steps on the left and the newest SQL on the right. */
export default function WorkingCard({ steps, onStop }) {
  const sql = steps.findLast((step) => step.step === 'written')?.sql
  return (
    <div className="card grid gap-x-7 gap-y-4 md:grid-cols-2" role="status">
      <WorkSteps steps={steps} />
      <div className="flex min-h-[230px] min-w-0 flex-col rounded-[10px] bg-ground p-3.5">
        <div className="mb-1 flex items-center justify-between">
          <strong className="font-semibold">SQL</strong>
          <button type="button" className="btn-link" onClick={onStop}>Stop</button>
        </div>
        {sql ? (
          <div key={sql} className="animate-page"><SqlLines lines={sql.split('\n').map((line) => [0, line])} /></div>
        ) : (
          <div className="flex animate-pulse flex-col gap-3 pt-2" aria-hidden="true">
            {['60%', '42%', '52%'].map((width) => <span key={width} className="h-3 rounded bg-raised" style={{ width }} />)}
          </div>
        )}
      </div>
    </div>
  )
}
