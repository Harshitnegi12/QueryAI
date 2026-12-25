import { formatDollars } from '../data/format.js'
import { EXAMPLES } from '../data/landing.js'
import BarList from './BarList.jsx'
import DesignPart from './DesignPart.jsx'
import Logo from './Logo.jsx'
import TopRight from './TopRight.jsx'

const example = EXAMPLES[1]

/** The page around the login and request forms, in the chosen design. */
export default function FormPage({ children }) {
  return <DesignPart name="FormPage" fallback={ClassicFormPage}>{children}</DesignPart>
}

/** Logo on top, a form on the left and an example answer beside it. */
function ClassicFormPage({ children }) {
  return (
    <div className="grid min-h-screen bg-card lg:grid-cols-2">
      <main className="flex flex-col gap-7 px-6 py-6 lg:px-7">
        <header className="flex items-center justify-between gap-3">
          <Logo />
          <div className="page-corner"><TopRight /></div>
        </header>
        {children}
      </main>
      <aside className="hidden flex-col items-center justify-center gap-6 border-l border-line bg-ground p-12 lg:flex">
        <div className="card w-full max-w-[520px] p-6 shadow-panel">
          <p className="text-[13px] text-quiet">{example.words.map(([, text]) => text).join('')}</p>
          <p className="mt-1.5 mb-4 text-[19px] font-semibold">{example.answer}</p>
          <BarList rows={example.rows.map(([name, value]) => ({ name, value }))} format={formatDollars} nameWidth="104px" />
        </div>
        <p className="w-full max-w-[520px] text-quiet">
          Ask in plain English. Every answer comes with its chart, table and the SQL behind it.
        </p>
      </aside>
    </div>
  )
}
