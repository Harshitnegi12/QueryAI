import { useAnswer } from '../../api/history.js'
import { useDataset } from '../../stores/datasetStore.js'
import { usePins } from '../../stores/pinStore.js'
import ErrorCard from '../ErrorCard.jsx'
import ResultChart from '../ResultChart.jsx'
import Skeleton from '../Skeleton.jsx'

/** Answers that the employee pinned in the chat, for the chosen database. */
export default function PinnedAnswers() {
  const { key } = useDataset()
  const pins = usePins((state) => state.pins).filter((pin) => pin.dataset === key)
  if (!pins.length) return null
  return (
    <>
      <h2 className="mt-1.5 text-[17px]">Your pinned answers</h2>
      <div className="grid grid-cols-1 items-start gap-[18px] lg:grid-cols-2">
        {pins.map((pin) => <PinnedAnswer key={pin.id} pin={pin} />)}
      </div>
    </>
  )
}

function PinnedAnswer({ pin }) {
  const remove = usePins((state) => state.toggle)
  const { data: answer, error, isPending, refetch } = useAnswer(pin.id)
  return (
    <section className="card">
      <div className="mb-2 flex items-start justify-between gap-3">
        <h3 className="pt-3">{pin.question}</h3>
        <button type="button" className="btn-link" onClick={() => remove(pin)}>Remove</button>
      </div>
      {isPending && <Skeleton className="h-40" />}
      {error && <ErrorCard error={error} onRetry={refetch} />}
      {answer && (answer.chart ? <ResultChart chart={answer.chart} /> : <p>{answer.summary}</p>)}
    </section>
  )
}
