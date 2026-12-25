import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import BarList from '../components/BarList.jsx'
import Logo from '../components/Logo.jsx'
import ModeButton from '../components/ModeButton.jsx'
import SqlLines from '../components/SqlLines.jsx'
import { formatMoney } from '../data/format.js'
import { CHECK_STEPS, EXAMPLES } from '../data/landing.js'

const ROLE_SECONDS = 1.9
const SECTION_HEADING = 'text-[clamp(32px,4vw,50px)]'

export default function Landing() {
  return (
    <div className="mx-auto max-w-[1240px] px-6 pt-5 pb-16">
      <header className="flex flex-wrap items-center justify-between gap-3">
        <Logo />
        <div className="flex gap-3">
          <ModeButton />
          <Link to="/login" className="btn btn-quiet">Log in</Link>
        </div>
      </header>
      <main>
        <section className="mt-14 flex flex-wrap items-end justify-between gap-7">
          <h1 className="flex-[1_1_560px] text-[clamp(42px,6.4vw,82px)] leading-none tracking-[-.035em]">
            Ask your database in plain English.
          </h1>
          <div className="flex flex-[0_1_340px] flex-col items-start gap-[18px]">
            <p className="text-lg text-quiet">
              QueryAI writes the SQL, has a second agent check it, then shows you a table and a chart.
            </p>
            <Link to="/login" className="btn btn-primary min-h-[52px] text-[17px]">Log in and ask</Link>
          </div>
        </section>
        <LiveExample />
        <CheckDemo />
        <Features />
        <section className="mt-24 flex flex-wrap items-center justify-between gap-3 rounded-[20px] bg-side px-10 py-12 text-side-ink">
          <h2 className="flex-[1_1_420px] text-[clamp(32px,4.4vw,56px)]">What do you want to know?</h2>
          <Link to="/login" className="btn min-h-[52px] bg-side-active text-[17px] text-side-active-ink">Log in and ask</Link>
        </section>
      </main>
      <footer className="mt-7 text-[13px] text-quiet">
        QueryAI is a final-year project at KCC ITM. Figures on this page come from the open Chinook sample database.
      </footer>
    </div>
  )
}

/** A question whose coloured words light up the matching SQL lines. */
function LiveExample() {
  const [example, setExample] = useState(EXAMPLES[0])
  const [activeRole, setActiveRole] = useState(1)
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    const wantsLessMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (isPaused || wantsLessMotion) return
    const roles = [...new Set(example.words.map(([role]) => role).filter(Boolean))].sort()
    const timer = setInterval(
      () => setActiveRole((role) => roles[(roles.indexOf(role) + 1) % roles.length]),
      ROLE_SECONDS * 1000,
    )
    return () => clearInterval(timer)
  }, [example, isPaused])

  const choose = (next) => {
    setExample(next)
    setActiveRole(1)
  }
  const pointAt = (role) => {
    setIsPaused(true)
    setActiveRole(role)
  }

  return (
    <section className="card mt-11 overflow-hidden rounded-[20px] p-0" aria-label="Example question">
      <div className="px-[30px] pt-7 pb-6">
        <div className="mb-[22px] flex flex-wrap gap-2">
          {EXAMPLES.map((item) => (
            <button key={item.title} type="button" className="chip" aria-pressed={item === example} onClick={() => choose(item)}>
              {item.question}
            </button>
          ))}
        </div>
        <p
          className="font-display text-[clamp(26px,3.6vw,46px)] leading-[1.35] font-medium tracking-tight"
          onMouseLeave={() => setIsPaused(false)}
        >
          {example.words.map(([role, text], index) =>
            role ? (
              <button
                key={index}
                type="button"
                onMouseEnter={() => pointAt(role)}
                onFocus={() => pointAt(role)}
                onBlur={() => setIsPaused(false)}
                className={`role-${role} inline-block rounded-[.28em] px-[.28em] transition-colors ${
                  role === activeRole ? 'bg-role text-on-accent' : 'bg-tint text-role'
                }`}
              >
                {text}
              </button>
            ) : (
              <span key={index}>{text}</span>
            ),
          )}
        </p>
        <p className="mt-3 text-quiet">Point at a coloured word to see the SQL it turns into.</p>
      </div>
      <div className="grid border-t border-line lg:grid-cols-2">
        <div className="min-w-0 bg-ground px-[22px] py-6">
          <SqlLines lines={example.sql} activeRole={activeRole} />
        </div>
        <div className="min-h-[260px] min-w-0 px-[30px] py-6">
          <h2 className="mb-3.5 font-sans text-[15px] font-semibold tracking-normal">{example.title}</h2>
          <BarList rows={example.rows.map(([name, value]) => ({ name, value }))} format={formatMoney} nameWidth={112} />
        </div>
      </div>
    </section>
  )
}

/** Four steps that show how the verifier catches a wrong query. */
function CheckDemo() {
  const [step, setStep] = useState(CHECK_STEPS[0])
  return (
    <section className="mt-24 grid items-start gap-10 lg:grid-cols-2">
      <div>
        <h2 className={SECTION_HEADING}>A second agent reads every query before it runs.</h2>
        <p className="mt-4 mb-[22px] max-w-[46ch] text-[17px] text-quiet">
          AI can write SQL that runs fine and still answers the wrong question. Step through a real case.
        </p>
        <div className="flex flex-col gap-2">
          {CHECK_STEPS.map((item, index) => (
            <button
              key={item.name}
              type="button"
              className="chip flex min-h-[52px] items-center gap-3.5"
              aria-pressed={item === step}
              onClick={() => setStep(item)}
            >
              <span className="font-mono font-semibold">{index + 1}</span>
              {item.name}
            </button>
          ))}
        </div>
      </div>
      <div className={`role-${step.role} flex min-h-[390px] min-w-0 flex-col gap-[18px] rounded-2xl bg-tint p-7`} aria-live="polite">
        <span className="self-start rounded-full bg-card px-2.5 py-0.5 text-[13px] font-semibold text-role">{step.tag}</span>
        <h3 className="text-3xl">{step.heading}</h3>
        <div className="rounded-[14px] bg-card p-4"><SqlLines lines={step.sql} /></div>
        <p className="text-base">{step.text}</p>
      </div>
    </section>
  )
}

const FEATURES = [
  {
    title: 'Charts pick themselves',
    text: 'Bar, line or pie, chosen from the shape of the result. Fine-tune it in the studio.',
    art: <path d="M15 46v40M49 26v60M83 8v78M117 34v52" stroke="var(--role)" strokeWidth="22" />,
  },
  {
    title: 'Sales on a world map',
    text: 'Revenue for all 24 billing countries in the Chinook data, one hover away.',
    art: (
      <g fill="var(--role)">
        <circle cx="40" cy="48" r="30" />
        <circle cx="104" cy="58" r="18" />
        <circle cx="142" cy="34" r="10" />
        <circle cx="166" cy="66" r="5" />
      </g>
    ),
  },
  {
    title: 'See how tables connect',
    text: 'Browse 11 tables, their columns and keys, on a map you can click.',
    art: (
      <g fill="var(--role)">
        <path d="M50 26H110V64H150" stroke="var(--role)" strokeWidth="4" fill="none" />
        <rect x="4" y="10" width="48" height="32" rx="7" />
        <rect x="86" y="10" width="48" height="32" rx="7" />
        <rect x="144" y="50" width="48" height="32" rx="7" />
      </g>
    ),
  },
  {
    title: 'Reports ready to send',
    text: 'Export the question, SQL, table and chart as PDF, Excel or CSV.',
    art: (
      <g>
        <rect x="34" y="4" width="62" height="82" rx="8" fill="var(--role)" />
        <path d="M46 24h38M46 38h38M46 52h22" stroke="var(--tint)" strokeWidth="5" strokeLinecap="round" />
      </g>
    ),
  },
]

function Features() {
  return (
    <section className="mt-24">
      <h2 className={`${SECTION_HEADING} mb-[26px]`}>Everything after the answer, too.</h2>
      <div className="grid gap-[18px] sm:grid-cols-2 lg:grid-cols-4">
        {FEATURES.map(({ title, text, art }, index) => (
          <article key={title} className={`role-${index + 1} rounded-2xl bg-tint p-7 transition-transform hover:-translate-y-1`}>
            <svg viewBox="0 0 200 90" className="h-[100px] max-w-full" aria-hidden="true">{art}</svg>
            <h3 className="mt-[18px] mb-2 text-2xl">{title}</h3>
            <p>{text}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
