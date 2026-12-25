import { useState } from 'react'
import { Link } from 'react-router'
import DataTable from './DataTable.jsx'
import Icon from './Icon.jsx'
import ResultChart from './ResultChart.jsx'
import Segments from './Segments.jsx'
import SqlLines from './SqlLines.jsx'

/** One checked answer: a sentence, then the chart, table or SQL. */
export default function AnswerCard({ answer, onAsk, isBusy }) {
  const { chart, fixes, follow_ups: followUps } = answer
  const [view, setView] = useState(chart ? 'chart' : 'table')
  const views = [
    ...(chart ? [{ value: 'chart', name: chart.type === 'number' ? 'Number' : 'Chart' }] : []),
    { value: 'table', name: 'Table' },
    { value: 'sql', name: 'SQL' },
  ]

  return (
    <article className="card flex flex-col gap-4">
      <CheckSteps fixCount={fixes.length} />
      <p className="text-xl leading-snug font-semibold text-balance">{answer.summary}</p>
      {fixes.length > 0 && (
        <div className="role-3 rounded-lg bg-tint px-[18px] py-3.5">
          <strong className="font-semibold text-role">Checked and corrected.</strong> {fixes.join(' ')}
        </div>
      )}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h2>{answer.title}</h2>
        <Segments label="Show as" options={views} value={view} onChange={setView} />
      </div>
      {view === 'chart' && <ResultChart chart={chart} />}
      {view === 'table' && <DataTable {...answer} />}
      {view === 'sql' && <SqlView sql={answer.sql} />}
      <div className="flex flex-wrap gap-2">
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

function CheckSteps({ fixCount }) {
  const corrected = fixCount === 1 ? 'Corrected once' : `Corrected ${fixCount} times`
  const steps = [
    'Found the data',
    'Wrote the query',
    'Safe to run',
    fixCount ? corrected : 'Matches your question',
    'Got the result',
  ]
  return (
    <ul className="flex flex-wrap gap-x-[18px] gap-y-1 text-[13px] text-quiet">
      {steps.map((step) => (
        <li key={step} className="flex items-center gap-1.5">
          <span className={step === corrected ? 'role-3 text-role' : 'text-accent'}>
            <Icon name="check" size={14} strokeWidth={3} />
          </span>
          {step}
        </li>
      ))}
    </ul>
  )
}

function SqlView({ sql }) {
  const [isCopied, setIsCopied] = useState(false)
  const copy = async () => {
    await navigator.clipboard.writeText(sql)
    setIsCopied(true)
  }
  return (
    <div className="rounded-lg bg-ground p-3.5">
      <SqlLines lines={sql.split('\n').map((line) => [0, line])} />
      <button type="button" className="btn-link mt-1 px-2.5" onClick={copy}>{isCopied ? 'Copied' : 'Copy SQL'}</button>
    </div>
  )
}
