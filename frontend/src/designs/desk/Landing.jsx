import { Link } from 'react-router'
import EditableQuestion from '../../components/chat/EditableQuestion.jsx'
import Icon from '../../components/Icon.jsx'
import More from '../../components/landing/More.jsx'
import ModeButton from '../../components/ModeButton.jsx'
import ResultChart from '../../components/ResultChart.jsx'
import Segments from '../../components/Segments.jsx'
import SqlLines from '../../components/SqlLines.jsx'
import { useDemo } from '../../hooks/useDemo.js'
import DeskLogo from './DeskLogo.jsx'

export default function Landing() {
  return (
    <>
      <div className="desk-land">
        <header>
          <DeskLogo />
          <div className="flex items-center gap-2.5">
            <a href="#how" className="top-link mr-3">How it works</a>
            <ModeButton />
            <Link to="/login" className="btn btn-primary">Log in</Link>
          </div>
        </header>
        <div className="mx-auto max-w-[1240px] px-6 pt-[clamp(30px,5vw,64px)] pb-14 max-sm:px-3">
          <div className="desk-hero">
            <h1>Answers from your database, in plain English</h1>
            <div>
              <p className="mb-[18px] text-[17px] text-quiet">Type a question. QueryAI writes the SQL, checks it, and returns a chart.</p>
              <div className="flex flex-wrap gap-3">
                <Link to="/request-access" className="btn btn-primary">Request access</Link>
                <Link to="/login" className="btn btn-quiet">Log in</Link>
              </div>
            </div>
          </div>
          <Flow />
        </div>
      </div>
      <More />
    </>
  )
}

/** Three steps side by side. Changing a word changes all of them. */
function Flow() {
  const { plan, setPlan, pointed, setPointed, starts, editable, sql, chart, summary } = useDemo()
  return (
    <div className="desk-flow">
      <Step number={1} title="You ask">
        <EditableQuestion editable={editable} onChange={setPlan} onPoint={setPointed} className="text-[21px] leading-[1.6]" />
        <p className="mt-4 mb-2 text-[13px] text-quiet">Change an underlined word, or start from one of these.</p>
        <Segments label="Example" options={starts} value={plan} onChange={setPlan} />
      </Step>
      <Step number={2} title="It writes and checks the SQL">
        <SqlLines lines={sql} activePart={pointed} className="text-[12.5px]" />
        <p className="role-4 mt-3.5 flex items-center gap-2 text-role"><Icon name="check" size={18} strokeWidth={2.4} />Matches the question</p>
      </Step>
      <Step number={3} title="You get the answer">
        <p className="mb-3 text-base font-semibold" aria-live="polite">{summary}</p>
        <ResultChart chart={chart} />
      </Step>
    </div>
  )
}

function Step({ number, title, children }) {
  return (
    <section>
      <h2><span className="desk-number">{number}</span>{title}</h2>
      <div className="p-4">{children}</div>
    </section>
  )
}
