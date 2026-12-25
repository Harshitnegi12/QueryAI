import { useState } from 'react'
import { Link } from 'react-router'
import { useHistory, useHistoryStats, useStar } from '../api/history.js'
import DonutChart from '../components/DonutChart.jsx'
import ErrorCard from '../components/ErrorCard.jsx'
import Icon from '../components/Icon.jsx'
import NothingFound from '../components/NothingFound.jsx'
import Segments from '../components/Segments.jsx'
import Skeleton from '../components/Skeleton.jsx'
import { formatCount, formatDateTime } from '../data/format.js'
import { useAskInChat } from '../hooks/useAskInChat.js'

const RESULTS = {
  right_first_time: { name: 'Right first time', role: 'role-1', color: 'var(--c1)' },
  corrected: { name: 'Fixed by verifier', role: 'role-2', color: 'var(--c2)' },
  not_answered: { name: 'Not answered', role: 'role-3', color: 'var(--c3)' },
}
const FILTERS = [
  { value: 'all', name: 'All' },
  { value: 'starred', name: 'Starred' },
  ...Object.entries(RESULTS).map(([value, { name }]) => ({ value, name })),
]

function resultOf({ status, corrections }) {
  if (status === 'failed') return RESULTS.not_answered
  return corrections > 0 ? RESULTS.corrected : RESULTS.right_first_time
}

export default function History() {
  const [search, setSearch] = useState('')
  const [result, setResult] = useState('all')
  const clear = () => {
    setSearch('')
    setResult('all')
  }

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
      <Questions search={search} result={result} onClear={clear} />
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

function Questions({ search, result, onClear }) {
  const { data: rows, error, isPending, refetch } = useHistory({ search, result })
  const askAgain = useAskInChat()
  const star = useStar()

  if (isPending) return <Skeleton className="h-60" />
  if (error) return <ErrorCard error={error} onRetry={refetch} />
  if (!rows.length) {
    if (search || result !== 'all') {
      return <NothingFound onClear={onClear}>{result === 'starred' && !search ? 'You have not starred a question yet.' : 'No question matches.'}</NothingFound>
    }
    return (
      <div className="card flex flex-col items-center gap-3 py-9 text-center">
        <p className="text-quiet">You have not asked a question yet.</p>
        <Link to="/chat" className="btn btn-primary">Ask a question</Link>
      </div>
    )
  }

  return (
    <div className="card relative overflow-x-auto px-3 py-2">
      <table className="table table-stack">
        <thead>
          <tr>
            {['Question', 'Result', 'Rows', 'When'].map((title) => <th key={title} scope="col">{title}</th>)}
            <th scope="col"><span className="sr-only">Ask again</span></th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => {
            const { name, role } = resultOf(row)
            return (
              <tr key={row.id}>
                <td className="min-w-56">
                  <div className="flex items-center gap-1 font-medium">
                    <button
                      type="button"
                      className={`-ml-3 grid size-11 shrink-0 place-items-center hover:text-accent ${row.starred ? 'text-accent [&_svg]:fill-current' : 'text-quiet'}`}
                      aria-label={`Star: ${row.question}`}
                      aria-pressed={Boolean(row.starred)}
                      onClick={() => star.mutate({ id: row.id, starred: !row.starred })}
                    >
                      <Icon name="star" />
                    </button>
                    {row.question}
                  </div>
                </td>
                <td data-label="Result"><span className={`tag ${role}`}>{name}</span></td>
                <td data-label="Rows" className="tabular-nums">{formatCount(row.row_count)}</td>
                <td data-label="When" className="whitespace-nowrap text-quiet">{formatDateTime(row.created_at)}</td>
                <td className="text-right"><button type="button" className="btn-link whitespace-nowrap" onClick={() => askAgain(row.question)}>Ask again</button></td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}
