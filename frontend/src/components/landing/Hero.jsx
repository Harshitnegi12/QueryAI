import { Link } from 'react-router'
import { formatDollars } from '../../data/format.js'
import { EXAMPLES } from '../../data/landing.js'
import BarList from '../BarList.jsx'
import Icon from '../Icon.jsx'
import SqlLines from '../SqlLines.jsx'

const TITLE = 'Answers from your database, in plain English'
const example = EXAMPLES[1]

export default function Hero() {
  return (
    <section className="relative bg-card">
      <Background />
      <div className="relative mx-auto grid max-w-[1160px] items-center gap-10 px-6 pt-12 md:pt-[72px] lg:grid-cols-[1.15fr_1fr]">
        <div>
          <h1 className="text-[clamp(34px,4.6vw,54px)] leading-[1.1] tracking-[-.03em]" aria-label={TITLE}>
            {TITLE.split(' ').map((word, index) => (
              <span key={index} aria-hidden="true" className="inline-block animate-rise whitespace-pre" style={{ animationDelay: `${index * 60}ms` }}>
                {`${word} `}
              </span>
            ))}
          </h1>
          <div className="animate-rise [animation-delay:420ms]">
            <p className="mt-[18px] mb-7 max-w-[56ch] text-lg text-quiet">
              Type a question. QueryAI writes the SQL, checks it, runs it with read-only access, and returns a chart and a table.
            </p>
            <div className="flex flex-wrap gap-3">
              <Link to="/request-access" className="btn btn-primary btn-shine min-h-12 px-[22px]">Request access</Link>
              <Link to="/login" className="btn btn-quiet min-h-12">Log in</Link>
            </div>
          </div>
        </div>
        <FloatingCards />
      </div>
    </section>
  )
}

/** A dot grid and a soft glow. They scroll slower than the text, which gives depth. */
function Background() {
  return (
    <div className="pointer-events-none absolute inset-0 overflow-hidden" aria-hidden="true">
      <div className="dot-grid parallax absolute inset-x-0 -top-10 h-[140%] [--shift:200px]" />
      <div className="parallax absolute -top-40 right-0 size-[760px] bg-radial from-accent/15 to-transparent to-70% [--shift:340px]" />
      <div className="absolute inset-x-0 bottom-0 h-40 bg-linear-to-t from-card to-transparent" />
    </div>
  )
}

/** Three cards at different depths. Nearer cards move faster while scrolling. */
function FloatingCards() {
  return (
    <div className="relative hidden h-[330px] lg:block" aria-hidden="true">
      <div className="parallax absolute top-0 right-0 w-[350px] [--shift:60px]">
        <div className="card animate-rise p-3 shadow-panel [animation-delay:300ms]">
          <SqlLines lines={example.sql} className="overflow-hidden text-[11px]" />
        </div>
      </div>
      <div className="parallax absolute bottom-0 left-0 w-[310px] [--shift:-90px]">
        <div className="card animate-rise p-4 shadow-panel [animation-delay:480ms]">
          <p className="mb-1 font-semibold">Revenue by country, 2024</p>
          <BarList rows={example.rows.slice(0, 4).map(([name, value]) => ({ name, value }))} format={formatDollars} nameWidth="82px" />
        </div>
      </div>
      <div className="parallax absolute right-6 bottom-5 hidden xl:block [--shift:-200px]">
        <div className="card flex animate-rise items-center gap-2 px-4 py-3 font-medium shadow-panel [animation-delay:660ms]">
          <span className="text-accent"><Icon name="check" size={16} strokeWidth={3} /></span>
          Query checked
        </div>
      </div>
    </div>
  )
}
