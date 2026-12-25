import { useState } from 'react'
import { Link } from 'react-router'
import { useDataset } from '../../stores/datasetStore.js'
import { usePanel } from '../../stores/panelStore.js'
import { usePins } from '../../stores/pinStore.js'
import DataTable from '../DataTable.jsx'
import Icon from '../Icon.jsx'
import ResultChart from '../ResultChart.jsx'
import Segments from '../Segments.jsx'
import SqlLines from '../SqlLines.jsx'
import EditableQuestion from './EditableQuestion.jsx'
import WorkSteps from './WorkSteps.jsx'

/** Groups whose bars open the detail panel. */
const HAS_DETAILS = ['product', 'category', 'place']

/** One checked answer: a sentence, then the chart, table or SQL. */
export default function AnswerCard({ answer, steps, onAsk, onChange, isBusy }) {
  const { chart, fixes, editable, follow_ups: followUps } = answer
  const [view, setView] = useState('chart')
  const [showSteps, setShowSteps] = useState(false)
  const [pointed, setPointed] = useState(0)
  const open = usePanel((state) => state.open)
  const views = [
    ...(chart ? [{ value: 'chart', name: chart.type === 'number' ? 'Number' : 'Chart' }] : []),
    { value: 'table', name: 'Table' },
    { value: 'sql', name: 'SQL' },
  ]
  const shown = view === 'chart' && !chart ? 'table' : view
  const group = editable?.plan.group
  const openDetails = HAS_DETAILS.includes(group)
    ? (name) => open({ kind: group, name, year: editable.plan.year ?? undefined })
    : undefined

  return (
    <article className={`card flex animate-page flex-col gap-4 transition-opacity ${isBusy ? 'opacity-60' : ''}`}>
      <div>
        {editable && <EditableQuestion editable={editable} onChange={onChange} onPoint={setPointed} isBusy={isBusy} />}
        <p className="mt-2 text-[22px] leading-snug font-semibold tracking-tight text-balance" aria-live="polite">{answer.summary}</p>
      </div>

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-x-3.5 gap-y-1">
          <span className="tag role-1 gap-1"><Icon name="check" size={14} strokeWidth={3} />{steps.length ? 'Checked' : 'From a checked query'}</span>
          {fixes.length > 0 && <span className="tag role-3">Corrected {fixes.length === 1 ? 'once' : `${fixes.length} times`}</span>}
          {steps.length > 0 && (
            <button type="button" className="btn-link" aria-expanded={showSteps} onClick={() => setShowSteps(!showSteps)}>
              {showSteps ? 'Hide the steps' : 'How it was checked'}
            </button>
          )}
        </div>
        <Segments label="Show as" options={views} value={shown} onChange={setView} />
      </div>
      {showSteps && <div className="animate-page border-l-2 border-line pl-[18px]"><WorkSteps steps={steps} isDone /></div>}

      {shown === 'chart' && <ResultChart chart={chart} onPick={openDetails} />}
      {shown === 'table' && <DataTable {...answer} />}
      {shown === 'sql' && <SqlView sql={answer.sql} lines={editable && !steps.length ? editable.sql_lines : null} activePart={pointed} />}

      <div className="flex flex-wrap gap-2">
        <PinButton answer={answer} />
        {chart && chart.type !== 'number' && (
          <Link to={`/studio?answer=${answer.id}`} className="btn btn-quiet">Change the chart</Link>
        )}
        <Link to={`/reports?answer=${answer.id}`} className="btn btn-quiet">Make a report</Link>
      </div>
      {followUps.length > 0 && (
        <div>
          <h3 className="label tracking-normal">Ask next</h3>
          <div className="flex flex-wrap gap-2">
            {followUps.map((question) => (
              <button key={question} type="button" className="chip" disabled={isBusy} onClick={() => onAsk(question)}>
                {question}
              </button>
            ))}
          </div>
        </div>
      )}
    </article>
  )
}

function PinButton({ answer: { id, question } }) {
  const { pins, toggle } = usePins()
  const { key } = useDataset()
  const isPinned = pins.some((pin) => pin.id === id)
  return (
    <button type="button" className="chip" aria-pressed={isPinned} onClick={() => toggle({ id, question, dataset: key })}>
      {isPinned ? 'Pinned to Home' : 'Pin to Home'}
    </button>
  )
}

/** `lines` has a role for each line, so a pointed word can light up its SQL. */
function SqlView({ sql, lines, activePart }) {
  const [isCopied, setIsCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(sql)
    setIsCopied(true)
  }
  return (
    <div className="rounded-lg bg-ground p-3.5">
      <SqlLines lines={lines ?? sql.split('\n').map((line) => [0, line])} activePart={lines ? activePart : 0} />
      <button type="button" className="btn-link mt-1 px-2.5" onClick={copy}>{isCopied ? 'Copied' : 'Copy SQL'}</button>
    </div>
  )
}
