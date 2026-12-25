import { useState } from 'react'
import { Link, useOutletContext, useSearchParams } from 'react-router'
import { errorMessage } from '../api/client.js'
import { useAnswer, useHistory } from '../api/history.js'
import { useDownloadReport } from '../api/reports.js'
import DataTable from '../components/DataTable.jsx'
import ErrorCard from '../components/ErrorCard.jsx'
import Icon from '../components/Icon.jsx'
import ResultChart from '../components/ResultChart.jsx'
import Segments from '../components/Segments.jsx'
import Skeleton from '../components/Skeleton.jsx'
import SqlLines from '../components/SqlLines.jsx'

const FORMATS = [
  { value: 'pdf', name: 'PDF' },
  { value: 'xlsx', name: 'Excel' },
  { value: 'csv', name: 'CSV' },
]
const PARTS = [
  { key: 'chart', name: 'Chart' },
  { key: 'table', name: 'Table' },
  { key: 'sql', name: 'SQL' },
]
const ANSWERS_SHOWN = 12

export default function Reports() {
  const { data: history, error, isPending, refetch } = useHistory()
  const [params, setParams] = useSearchParams()
  const [format, setFormat] = useState('pdf')
  const [parts, setParts] = useState({ chart: true, table: true, sql: true })
  const download = useDownloadReport()

  if (isPending) return <Skeleton className="h-[480px]" />
  if (error) return <ErrorCard error={error} onRetry={refetch} />

  const answers = latestAnswers(history)
  if (!answers.length) {
    return (
      <section className="card flex flex-col items-start gap-4">
        <p>A report is made from one of your answers. Ask a question first, then come back here.</p>
        <Link to="/chat" className="btn btn-primary">Ask a question</Link>
      </section>
    )
  }

  const id = Number(params.get('answer')) || answers[0].id
  return (
    <div className="grid items-start grid-cols-1 gap-[18px] xl:grid-cols-[340px_minmax(0,1fr)]">
      <section className="card flex flex-col gap-[18px]">
        <div>
          <h2 className="label tracking-normal">1. Pick an answer</h2>
          <div className="flex max-h-[340px] flex-col gap-2 overflow-y-auto">
            {answers.map((answer) => (
              <button
                key={answer.id}
                type="button"
                className="chip"
                aria-pressed={answer.id === id}
                onClick={() => setParams({ answer: answer.id }, { replace: true })}
              >
                {answer.question}
              </button>
            ))}
          </div>
        </div>
        <div>
          <h2 className="label tracking-normal">2. Pick a file type</h2>
          <Segments label="File type" options={FORMATS} value={format} onChange={setFormat} />
        </div>
        {format === 'pdf' && (
          <div>
            <h2 className="label tracking-normal">3. Choose what goes in</h2>
            <div className="flex flex-wrap gap-2">
              {PARTS.map(({ key, name }) => (
                <button key={key} type="button" className="chip" aria-pressed={parts[key]} onClick={() => setParts({ ...parts, [key]: !parts[key] })}>
                  {name}
                </button>
              ))}
            </div>
          </div>
        )}
        <button type="button" className="btn btn-primary" disabled={download.isPending} onClick={() => download.mutate({ id, format, ...parts })}>
          {download.isPending ? 'Making the file' : `Download ${FORMATS.find((item) => item.value === format).name}`}
        </button>
        <div role="status"><FileStatus download={download} /></div>
      </section>
      <Preview id={id} parts={format === 'pdf' ? parts : { table: true }} />
    </div>
  )
}

/** What happens with the file: being made, ready, or not possible. */
function FileStatus({ download }) {
  if (download.isError) return errorMessage(download.error)
  if (download.isPending) {
    return (
      <p className="flex items-center gap-3">
        <span className="size-6 animate-spin rounded-full border-2 border-accent border-t-transparent" />
        Running the query and making the file
      </p>
    )
  }
  if (!download.isSuccess) return null
  return (
    <div className="flex animate-page items-center gap-3">
      <span className="icon-box"><Icon name="check" strokeWidth={2.4} /></span>
      <div className="min-w-0">
        <p className="font-semibold">Your file is ready</p>
        <p className="text-[13px] wrap-anywhere text-quiet">{download.data} is in your downloads.</p>
      </div>
    </div>
  )
}

/** The newest answer for each question. */
function latestAnswers(history) {
  const byQuestion = new Map()
  for (const row of history) {
    const key = row.question.toLowerCase()
    if (row.status === 'success' && !byQuestion.has(key)) byQuestion.set(key, row)
  }
  return [...byQuestion.values()].slice(0, ANSWERS_SHOWN)
}

function Preview({ id, parts }) {
  const { user } = useOutletContext()
  const { data: answer, error, isPending, refetch } = useAnswer(id)
  if (isPending) return <Skeleton className="h-[480px]" />
  if (error) return <ErrorCard error={error} onRetry={refetch} />

  return (
    <div className="min-w-0 rounded-[10px] bg-raised p-4 md:p-7">
      {/* Paper is white in night mode too. */}
      <article data-mode="day" className="mx-auto flex min-h-[520px] max-w-[680px] flex-col gap-5 rounded-md bg-card p-5 text-ink md:p-9">
        <header>
          <h2 className="text-2xl">{answer.title || answer.question}</h2>
          <p className="mt-1.5 text-[13px] text-quiet">Made by {user.name} with QueryAI</p>
        </header>
        <div>
          <p className="text-quiet">{answer.question}</p>
          <p className="mt-1 text-[17px] font-semibold">{answer.summary}</p>
        </div>
        {parts.chart && answer.chart && <ResultChart chart={answer.chart} />}
        {parts.table && <DataTable {...answer} />}
        {parts.sql && <div className="rounded-lg bg-ground p-3"><SqlLines lines={answer.sql.split('\n').map((line) => [0, line])} className="text-xs" /></div>}
      </article>
    </div>
  )
}
