import Icon from '../Icon.jsx'

/** Name while working, name when done, and the detail that the server sent. */
const STEPS = {
  written: ['Reading the question and writing SQL', 'Wrote the SQL'],
  safe: ['Checking that it only reads data', 'Safe to run'],
  matches: ['Comparing it with your question', 'Matches your question'],
  answer: ['Running it', 'Got the result'],
}

function detailOf(step) {
  if (step.step === 'written') return step.title
  if (step.step === 'safe') return 'It only reads data. All tables and columns exist.'
  return ''
}

/**
 * The steps that the server reported, and the ones to come. A problem found by the
 * checker stays in the list, and the steps start again below it.
 */
export default function WorkSteps({ steps, isDone }) {
  const lastProblem = steps.findLastIndex((step) => step.step === 'problem')
  const current = steps.slice(lastProblem + 1).map((step) => step.step)
  const waiting = Object.keys(STEPS).filter((name) => !current.includes(name))

  return (
    <ol>
      {steps.map((step, index) => (
        <Row key={index} state={step.step === 'problem' ? 'problem' : 'done'} detail={step.step === 'problem' ? step.text : detailOf(step)}>
          {step.step === 'problem' ? 'Found a mistake' : STEPS[step.step][1]}
        </Row>
      ))}
      {waiting.map((name, index) => {
        if (isDone) return <Row key={name} state="done">{STEPS[name][1]}</Row>
        const isNow = index === 0
        const isFixing = isNow && name === 'written' && lastProblem >= 0
        return <Row key={name} state={isNow ? 'now' : 'waiting'}>{isFixing ? 'Writing a corrected query' : STEPS[name][0]}</Row>
      })}
    </ol>
  )
}

const MARKS = {
  done: 'border-accent bg-accent text-on-accent',
  problem: 'role-3 border-role bg-role text-on-accent',
  now: 'animate-spin border-accent border-t-transparent',
  waiting: 'border-line',
}

function Row({ state, detail, children }) {
  return (
    <li className={`grid grid-cols-[24px_minmax(0,1fr)] gap-3 py-1.5 ${state === 'waiting' ? 'text-quiet' : ''} ${state === 'now' ? 'font-semibold' : ''}`}>
      <span className={`mt-px grid size-[22px] place-items-center rounded-full border-[1.5px] ${MARKS[state]}`}>
        {(state === 'done' || state === 'problem') && <Icon name="check" size={12} strokeWidth={3} />}
      </span>
      <span>
        {children}
        {detail && <span className="block text-[13px] font-normal wrap-anywhere text-quiet">{detail}</span>}
      </span>
    </li>
  )
}
