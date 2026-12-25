import { useEffect, useRef, useState } from 'react'
import AnswerCard from '../components/AnswerCard.jsx'
import { useChat } from '../stores/chatStore.js'

const EXAMPLES = [
  { question: 'Top 5 artists by revenue in 2025', hint: 'See a bar chart' },
  { question: 'Which countries brought the most revenue in 2024?', hint: 'See a bar chart' },
  { question: 'Monthly sales in 2025', hint: 'See month by month' },
  { question: 'How many tracks were never sold?', hint: 'See one number' },
]

// On a touch screen, focusing the box would open the keyboard over the examples.
const HAS_MOUSE = window.matchMedia('(pointer: fine)').matches

export default function Chat() {
  const { messages, ask, clear } = useChat()
  const isBusy = messages.some((message) => message.isLoading)

  return (
    <div className="flex flex-1 flex-col gap-[18px]">
      {messages.length === 0 ? (
        <Examples onAsk={ask} />
      ) : (
        <button type="button" className="btn-link self-start" disabled={isBusy} onClick={clear}>Start a new chat</button>
      )}
      {messages.map((message, index) => (
        <Message
          key={message.id}
          message={message}
          isLast={index === messages.length - 1}
          isBusy={isBusy}
          onAsk={ask}
        />
      ))}
      <AskBar onAsk={ask} isBusy={isBusy} />
    </div>
  )
}

function Examples({ onAsk }) {
  return (
    <section>
      <h2 className="mb-3.5">Start with an example</h2>
      <div className="grid grid-cols-1 gap-[18px] md:grid-cols-2">
        {EXAMPLES.map(({ question, hint }) => (
          <button
            key={question}
            type="button"
            className="card flex min-h-[104px] flex-col justify-between gap-3.5 text-left transition-colors hover:border-accent"
            onClick={() => onAsk(question)}
          >
            <span className="text-[17px] font-medium">{question}</span>
            <span className="text-[13px] text-quiet">{hint}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

function Message({ message, isLast, isBusy, onAsk }) {
  const { question, answer, error, isLoading } = message
  const element = useRef(null)

  useEffect(() => {
    if (isLast) element.current.scrollIntoView({ block: 'start' })
  }, [isLast, isLoading])

  return (
    <section ref={element} className="flex scroll-mt-20 flex-col lg:scroll-mt-4 gap-3" aria-live="polite">
      <p className="max-w-[760px] self-end rounded-[10px] border border-line bg-card px-[18px] py-3 text-[17px] font-medium break-words">
        {question}
      </p>
      {isLoading && (
        <p className="card flex items-center gap-3 text-quiet">
          <span className="size-2.5 animate-pulse rounded-full bg-accent" aria-hidden="true" />
          Writing the query and checking it. This can take a few seconds.
        </p>
      )}
      {error && (
        <div className="card flex flex-wrap items-center justify-between gap-3" role="alert">
          <p>{error}</p>
          <button type="button" className="btn btn-quiet" disabled={isBusy} onClick={() => onAsk(question)}>Try again</button>
        </div>
      )}
      {answer && <AnswerCard answer={answer} onAsk={onAsk} isBusy={isBusy} />}
    </section>
  )
}

function AskBar({ onAsk, isBusy }) {
  const [question, setQuestion] = useState('')
  const text = question.trim()

  const submit = (event) => {
    event.preventDefault()
    if (text.length < 3 || isBusy) return
    onAsk(text)
    setQuestion('')
  }

  return (
    <form
      onSubmit={submit}
      className="sticky bottom-4 z-10 mt-auto flex gap-2.5 rounded-[10px] border border-quiet bg-card p-2.5 shadow-lg"
    >
      <input
        aria-label="Your question"
        className="min-w-0 flex-1 bg-transparent px-3 text-[17px] placeholder:text-quiet"
        placeholder="Ask about sales, artists, customers or tracks"
        autoComplete="off"
        autoFocus={HAS_MOUSE}
        minLength={3}
        maxLength={500}
        value={question}
        onChange={(event) => setQuestion(event.target.value)}
      />
      <button type="submit" className="btn btn-primary" disabled={isBusy}>Ask</button>
    </form>
  )
}
