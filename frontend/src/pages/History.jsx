import { useState } from 'react'
import { useNavigate } from 'react-router'
import { useHistory, useHistoryStats } from '../api/history.js'
import DonutChart from '../components/DonutChart.jsx'
import ErrorCard from '../components/ErrorCard.jsx'
import Segments from '../components/Segments.jsx'
import Skeleton from '../components/Skeleton.jsx'
import { formatCount, formatDateTime } from '../data/format.js'
import { useChat } from '../stores/chatStore.js'

const RESULTS = {
  right_first_time: { name: 'Right first time', role: 'role-1', color: 'var(--c1)' },
  corrected: { name: 'Fixed by verifier', role: 'role-2', color: 'var(--c2)' },
  not_answered: { name: 'Not answered', role: 'role-3', color: 'var(--c3)' },
}
const FILTERS = [
  { value: 'all', name: 'All' },
  ...Object.entries(RESULTS).map(([value, { name }]) => ({ value, name })),
]

function resultOf({ status, corrections }) {
  if (status === 'failed') return RESULTS.not_answered
  return corrections > 0 ? RESULTS.corrected : RESULTS.right_first_time
}

export default function History() {
  const [search, setSearch] = useState('')
  const [result, setResult] = useState('all')

  return (
    <>
      <Overview onPickWord={setSearch} />
      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          aria-label="Search your questions"
          className="field flex-[1_1_260px]"
          placeholder="Search your questions"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <Segments label="Result" options={FILTERS} value={result} onChange={setResult} />
      </div>
      <Questions search={search} result={result} />
    </>
  )
}

function Overview({ onPickWord }) {
  const { data: stats } = useHistoryStats()
  const { data: questions } = useHistory()
  if (!stats || !questions?.length) return null

  const rows = Object.entries(RESULTS).map(([key, { name, color }]) => ({ name, color, value: stats[key] }))
  return (
    <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2">
      <section className="card">
        <h2 className="mb-3.5">How your questions went</h2>
        <DonutChart rows={rows} label="Share of questions by result" />
      </section>
      <section className="card">
        <h2 className="mb-2.5">Words you use most</h2>
        <div className="flex flex-wrap items-center gap-x-[18px]">
          {findTopWords(questions).map(({ word, size }) => (
            <button
              key={word}
              type="button"
              className="min-h-9 font-semibold hover:text-accent"
              style={{ fontSize: size }}
              onClick={() => onPickWord(word)}
            >
              {word}
            </button>
          ))}
        </div>
      </section>
    </div>
  )
}

const SMALL_WORDS = new Set(
  'the and for from with what which who how many much are was were did does our show list give have has that this most each all per top'.split(' '),
)

/** The ten most used words. More use gives a bigger size, from 16 to 34 pixels. */
function findTopWords(questions) {
  const counts = new Map()
  for (const { question } of questions) {
    const words = new Set(question.toLowerCase().match(/[\p{L}\p{N}]{3,}/gu))
    for (const word of words) {
      if (!SMALL_WORDS.has(word)) counts.set(word, (counts.get(word) ?? 0) + 1)
    }
  }
  const top = [...counts].sort((a, b) => b[1] - a[1]).slice(0, 10)
  const highest = top[0]?.[1] ?? 1
  return top.map(([word, count]) => ({ word, size: 16 + Math.round((count / highest) * 18) }))
}

function Questions({ search, result }) {
  const { data: rows, error, isPending, refetch } = useHistory({ search, result })
  const ask = useChat((state) => state.ask)
  const navigate = useNavigate()

  if (isPending) return <Skeleton className="h-60" />
  if (error) return <ErrorCard error={error} onRetry={refetch} />
  if (!rows.length) {
    const isFiltered = search || result !== 'all'
    return (
      <p className="card text-quiet">
        {isFiltered ? 'No question matches. Clear the search or pick another result.' : 'You have not asked a question yet.'}
      </p>
    )
  }

  const askAgain = (question) => {
    ask(question)
    navigate('/chat')
  }

  return (
    <div className="card relative overflow-x-auto px-3 py-2">
      <table className="table table-stack">
        <thead>
          <tr>
            {['Question', 'Result', 'Rows', 'When'].map((title) => <th key={title} scope="col">{title}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const { name, role } = resultOf(row)
            return (
              <tr key={row.id}>
                <td className="min-w-56">
                  <button type="button" className="min-h-11 text-left font-medium hover:text-accent pointer-fine:min-h-0" title="Ask this again" onClick={() => askAgain(row.question)}>
                    {row.question}
                  </button>
                </td>
                <td data-label="Result"><span className={`tag ${role}`}>{name}</span></td>
                <td data-label="Rows" className="tabular-nums">{formatCount(row.row_count)}</td>
                <td data-label="When" className="whitespace-nowrap text-quiet">{formatDateTime(row.created_at)}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
