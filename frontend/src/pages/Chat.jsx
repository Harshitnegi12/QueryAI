import { useEffect, useRef } from 'react'
import AnswerCard from '../components/chat/AnswerCard.jsx'
import QuestionBox from '../components/chat/QuestionBox.jsx'
import WorkingCard from '../components/chat/WorkingCard.jsx'
import Icon from '../components/Icon.jsx'
import { useChat } from '../stores/chatStore.js'
import { useDataset } from '../stores/datasetStore.js'

// On a touch screen, focusing the box would open the keyboard over the examples.
const HAS_MOUSE = window.matchMedia('(pointer: fine)').matches
const HELP_QUESTIONS = 3

export default function Chat() {
  const { messages, ask, clear } = useChat()
  const isBusy = messages.some((message) => message.isLoading)

  return (
    <div className="flex flex-1 flex-col gap-[18px]">
      {messages.length === 0 ? (
        <Examples onAsk={ask} />
      ) : (
        <button type="button" className="btn-link self-start" onClick={clear}>Start a new chat</button>
      )}
      {messages.map((message, index) => (
        <Message key={message.id} message={message} isLast={index === messages.length - 1} isBusy={isBusy} />
      ))}
      <div className="sticky bottom-4 z-10 mt-auto rounded-[10px] border border-quiet bg-card p-2.5 shadow-lg">
        <QuestionBox onAsk={ask} isBusy={isBusy} isAbove autoFocus={HAS_MOUSE} />
      </div>
    </div>
  )
}

function Examples({ onAsk }) {
  const { ideas } = useDataset()
  return (
    <section>
      <h2 className="mb-3.5 text-[17px]">Start with an example, or type your own</h2>
      <div className="grid grid-cols-1 gap-3 md:grid-cols-2 xl:grid-cols-3">
        {ideas.map(({ question, hint, icon }) => (
          <button
            key={question}
            type="button"
            className="card flex min-h-[132px] flex-col justify-between gap-3 text-left transition hover:-translate-y-0.5 hover:border-accent"
            onClick={() => onAsk(question)}
          >
            <span className="icon-box"><Icon name={icon} /></span>
            <span className="text-base font-semibold text-balance">{question}</span>
            <span className="text-[13px] text-quiet">{hint}</span>
          </button>
        ))}
      </div>
    </section>
  )
}

function Message({ message, isLast, isBusy }) {
  const { id, question, steps, answer, error, isLoading, isStopped, isMisunderstood, isChanging } = message
  const { ask, stop, change } = useChat()
  const { ideas } = useDataset()
  const element = useRef(null)

  useEffect(() => {
    if (isLast) element.current.scrollIntoView({ block: 'start' })
  }, [isLast, isLoading])

  return (
    <section ref={element} className="flex scroll-mt-20 flex-col gap-3 lg:scroll-mt-4" aria-live="polite">
      <p className="max-w-[760px] self-end rounded-xl rounded-br-[3px] bg-side-active px-[18px] py-[11px] text-base font-medium break-words">
        {question}
      </p>
      {isLoading && <WorkingCard steps={steps} onStop={stop} />}
      {isStopped && (
        <Notice text="Stopped. Nothing was saved.">
          <button type="button" className="btn btn-quiet" disabled={isBusy} onClick={() => ask(question)}>Ask it again</button>
        </Notice>
      )}
      {error && !isMisunderstood && (
        <Notice text={error}>
          <button type="button" className="btn btn-quiet" disabled={isBusy} onClick={() => ask(question)}>Try again</button>
        </Notice>
      )}
      {error && isMisunderstood && (
        <div className="card" role="alert">
          <h3 className="text-lg">I could not match that to the data</h3>
          <p className="mt-1.5 mb-3.5 text-quiet">{error} These questions work:</p>
          <div className="flex flex-wrap gap-2">
            {ideas.slice(0, HELP_QUESTIONS).map(({ question: idea }) => (
              <button key={idea} type="button" className="chip" disabled={isBusy} onClick={() => ask(idea)}>{idea}</button>
            ))}
          </div>
        </div>
      )}
      {answer && <AnswerCard answer={answer} steps={steps} onAsk={ask} onChange={(plan) => change(id, plan)} isBusy={isBusy || isChanging} />}
    </section>
  )
}

function Notice({ text, children }) {
  return (
    <div className="card flex flex-wrap items-center justify-between gap-3" role="alert">
      <p>{text}</p>
      {children}
    </div>
  )
}
