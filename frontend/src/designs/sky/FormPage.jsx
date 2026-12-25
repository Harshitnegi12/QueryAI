import ModeButton from '../../components/ModeButton.jsx'
import { formatDollars } from '../../data/format.js'
import { EXAMPLES } from '../../data/landing.js'
import SkyLogo from './SkyLogo.jsx'
import Waves from './Waves.jsx'

const { answer, rows } = EXAMPLES[0]
const highest = rows[0][1]
/** The tallest bar leaves room for its number and name. */
const FULL_HEIGHT = 72

/** Login and Request access: one wide panel over the waves, with an example answer on its blue side. */
export default function FormPage({ children }) {
  return (
    <div className="sky-door">
      <Waves kind="form" />
      <header>
        <SkyLogo />
        <ModeButton />
      </header>
      <div className="sky-panel">
        <aside>
          <div>
            <h2 className="text-[30px]">Ask in plain English. Get the answer as a chart.</h2>
            <p className="mt-3 text-base">{answer}</p>
          </div>
          <div className="sky-white-bars" aria-hidden="true">
            {rows.map(([name, value]) => (
              <div key={name}>
                <strong className="font-semibold">{formatDollars(value)}</strong>
                <span className="sky-white-bar" style={{ height: `${(value / highest) * FULL_HEIGHT}%` }} />
                <span className="truncate">{name}</span>
              </div>
            ))}
          </div>
          <p>Every answer shows its SQL, and a second AI agent checks it first.</p>
        </aside>
        <main>{children}</main>
      </div>
    </div>
  )
}
