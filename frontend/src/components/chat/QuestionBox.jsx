import { useState } from 'react'
import { useHistory } from '../../api/history.js'
import { useDataset } from '../../stores/datasetStore.js'
import Icon from '../Icon.jsx'

const MIN_LETTERS = 3
const SUGGESTED = 4

/** The box for a question. While typing it offers examples and earlier questions that match. */
export default function QuestionBox({ onAsk, isBusy = false, isAbove = false, autoFocus = false, className = '' }) {
  const { placeholder } = useDataset()
  const [question, setQuestion] = useState('')
  const [isOpen, setIsOpen] = useState(false)
  const [active, setActive] = useState(-1)
  const text = question.trim()
  const matches = useMatches(text)
  const showList = isOpen && matches.length > 0

  const ask = (value) => {
    if (value.length < MIN_LETTERS || isBusy) return
    onAsk(value)
    setQuestion('')
    setIsOpen(false)
    setActive(-1)
  }
  const onKeyDown = (event) => {
    if (event.key === 'Escape') setIsOpen(false)
    if (!showList || !['ArrowDown', 'ArrowUp'].includes(event.key)) return
    event.preventDefault()
    const step = event.key === 'ArrowDown' ? 1 : -1
    setActive((active + step + matches.length + 1) % (matches.length + 1))
  }

  return (
    <form
      className={`relative flex gap-2.5 ${className}`}
      onSubmit={(event) => {
        event.preventDefault()
        ask(showList && matches[active] ? matches[active] : text)
      }}
      onBlur={(event) => !event.currentTarget.contains(event.relatedTarget) && setIsOpen(false)}
    >
      <input
        aria-label="Your question"
        role="combobox"
        aria-expanded={showList}
        aria-controls="question-matches"
        className="field min-h-12 min-w-0 flex-1 text-base"
        placeholder={placeholder}
        autoComplete="off"
        autoFocus={autoFocus}
        minLength={MIN_LETTERS}
        maxLength={500}
        value={question}
        onKeyDown={onKeyDown}
        onChange={(event) => {
          setQuestion(event.target.value)
          setIsOpen(true)
          setActive(-1)
        }}
      />
      <button type="submit" className="btn btn-primary min-h-12 px-6" disabled={isBusy}>
        <span className="extra-icon"><Icon name="send" size={18} /></span>
        Ask
      </button>
      {showList && (
        <ul id="question-matches" role="listbox" className={`absolute inset-x-0 z-20 overflow-hidden rounded-[10px] border border-line bg-card shadow-lg ${isAbove ? 'bottom-[calc(100%+18px)]' : 'top-[calc(100%+6px)]'}`}>
          {matches.map((match, index) => (
            <li key={match} role="option" aria-selected={index === active}>
              <button type="button" tabIndex={-1} className={`flex min-h-[46px] w-full items-center gap-3 px-4 text-left hover:bg-side-active ${index === active ? 'bg-side-active' : ''}`} onClick={() => ask(match)}>
                <Icon name="search" size={18} />
                <span className="truncate">{match}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </form>
  )
}

/** Examples and answered questions of this database that hold every typed word. */
function useMatches(text) {
  const { key, ideas } = useDataset()
  const { data: history = [] } = useHistory()
  if (text.length < 2) return []
  const words = text.toLowerCase().split(/\s+/)
  const known = [
    ...ideas.map(({ question }) => question),
    ...history.filter((row) => row.dataset === key && row.status === 'success').map(({ question }) => question),
  ]
  return [...new Set(known)]
    .filter((question) => question !== text && words.every((word) => question.toLowerCase().includes(word)))
    .slice(0, SUGGESTED)
}
