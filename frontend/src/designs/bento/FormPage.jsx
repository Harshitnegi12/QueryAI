import Icon from '../../components/Icon.jsx'
import ModeButton from '../../components/ModeButton.jsx'
import { formatDollars } from '../../data/format.js'
import { EXAMPLES } from '../../data/landing.js'
import BentoLogo from './BentoLogo.jsx'
import Podium from './Podium.jsx'

const { answer, rows } = EXAMPLES[0]

/** Login and Request access: the form in one tile, an example answer in the tiles beside it. */
export default function FormPage({ children }) {
  return (
    <div className="bento-door">
      <header className="flex items-center justify-between">
        <BentoLogo />
        <ModeButton />
      </header>
      <div className="bento-grid flex-1">
        <main className="card bento-5 bento-form">{children}</main>
        <aside className="bento-7 bento-side">
          <div className="card bento-dark">
            <div>
              <h2 className="text-[clamp(28px,3vw,38px)]">Ask in plain English. Get the answer as a chart.</h2>
              <p className="mt-3 text-base">{answer}</p>
            </div>
            <Podium rows={rows.map(([name, value]) => ({ name, value }))} format={formatDollars} />
          </div>
          <div className="card bento-hot">
            <Icon name="check" size={30} strokeWidth={2.6} />
            <strong>Checked twice</strong>
            <p>A second AI agent reads every query before it runs.</p>
          </div>
          <div className="card">
            <Icon name="database" size={30} />
            <strong>Real sample data</strong>
            <p className="text-quiet">412 invoices, 59 customers and 24 countries of a music store.</p>
          </div>
        </aside>
      </div>
    </div>
  )
}
