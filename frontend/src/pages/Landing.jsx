import { useEffect, useState } from 'react'
import { Link } from 'react-router'
import BarList from '../components/BarList.jsx'
import Icon from '../components/Icon.jsx'
import Logo from '../components/Logo.jsx'
import ModeButton from '../components/ModeButton.jsx'
import Segments from '../components/Segments.jsx'
import SqlLines from '../components/SqlLines.jsx'
import { formatMoney } from '../data/format.js'
import { CHECK_STEPS, EXAMPLES, FEATURES } from '../data/landing.js'

const HIGHLIGHT_SECONDS = 2.6
const WIDTH = 'mx-auto max-w-[1160px] px-6'
const SECTION_TITLE = 'text-[clamp(26px,3vw,34px)]'
const MENU_PREVIEW = ['Home', 'Ask a question', 'Make a chart', 'Browse data', 'World map', 'Reports', 'My history']

export default function Landing() {
  return (
    <>
      <div className="bg-card">
        <header className="border-b border-line">
          <div className={`${WIDTH} flex flex-wrap items-center justify-between gap-3 py-3`}>
            <Logo />
            <div className="flex items-center gap-3 md:gap-5">
              <a href="#how" className="hidden text-quiet hover:text-ink md:block">How it works</a>
              <a href="#features" className="hidden text-quiet hover:text-ink md:block">Features</a>
              <ModeButton />
              <Link to="/login" className="btn btn-primary">Log in</Link>
            </div>
          </div>
        </header>
        <section className={`${WIDTH} pt-12 md:pt-[72px]`}>
          <h1 className="max-w-[17ch] text-[clamp(34px,4.6vw,54px)] leading-[1.1] tracking-[-.03em]">
            Answers from your database, in plain English
          </h1>
          <p className="mt-[18px] mb-7 max-w-[56ch] text-lg text-quiet">
            Type a question. QueryAI writes the SQL, checks it, runs it with read-only access, and returns a chart and a table.
          </p>
          <div className="flex flex-wrap gap-3">
            <Link to="/login" className="btn btn-primary min-h-12 px-[22px]">Log in</Link>
            <a href="#how" className="btn btn-quiet min-h-12">See how it works</a>
          </div>
        </section>
      </div>
      <ProductView />
      <QueryCheck />
      <Features />
      <section className={`${WIDTH} py-[72px]`}>
        <div className="flex flex-wrap items-center justify-between gap-4 border-t border-line pt-10">
          <div>
            <h2 className="text-2xl">Have an account?</h2>
            <p className="mt-1.5 text-quiet">Log in with your work email. New employees get an account from their admin.</p>
          </div>
          <Link to="/login" className="btn btn-primary min-h-12 px-[22px]">Log in</Link>
        </div>
      </section>
      <footer className="border-t border-line">
        <p className={`${WIDTH} py-[22px] text-[13px] text-quiet`}>
          QueryAI is a final-year project at KCC ITM. Figures on this page come from the open Chinook sample database.
        </p>
      </footer>
    </>
  )
}

/** A working preview of the app: the highlighted word and its SQL lines belong together. */
function ProductView() {
  const [example, setExample] = useState(EXAMPLES[0])
  const [activePart, setActivePart] = useState(1)
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    const wantsLessMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (isPaused || wantsLessMotion) return
    const parts = [...new Set(example.words.map(([part]) => part).filter(Boolean))].sort()
    const timer = setInterval(
      () => setActivePart((part) => parts[(parts.indexOf(part) + 1) % parts.length]),
      HIGHLIGHT_SECONDS * 1000,
    )
    return () => clearInterval(timer)
  }, [example, isPaused])

  const choose = (next) => {
    setExample(next)
    setActivePart(1)
  }
  const pointAt = (part) => {
    setIsPaused(true)
    setActivePart(part)
  }

  return (
    <section aria-label="Product preview" className="bg-[linear-gradient(var(--s1)_50%,var(--bg)_50%)]">
      <div className={`${WIDTH} pt-12`}>
        <div className="overflow-hidden rounded-xl border border-line bg-ground shadow-panel lg:grid lg:grid-cols-[190px_minmax(0,1fr)]">
          <div className="hidden flex-col gap-0.5 border-r border-line bg-side px-3 py-[18px] text-side-ink lg:flex" aria-hidden="true">
            <span className="px-3 pb-3 text-base font-semibold text-ink">QueryAI</span>
            {MENU_PREVIEW.map((name) => (
              <span
                key={name}
                className={`rounded-md px-3 py-2 ${name === 'Ask a question' ? 'bg-side-active font-semibold text-side-active-ink' : ''}`}
              >
                {name}
              </span>
            ))}
          </div>
          <div className="flex min-w-0 flex-col gap-4 p-4 md:p-[22px]">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <Segments
                label="Example"
                options={EXAMPLES.map((item) => ({ value: item, name: item.name }))}
                value={example}
                onChange={choose}
              />
              <span className="text-[13px] text-quiet">Sample data</span>
            </div>
            <div className="card py-4">
              <p className="text-[13px] text-quiet">Question</p>
              <p className="text-[21px] leading-[1.6] font-medium" onMouseLeave={() => setIsPaused(false)}>
                {example.words.map(([part, text], index) =>
                  part ? (
                    <button
                      key={index}
                      type="button"
                      onMouseEnter={() => pointAt(part)}
                      onFocus={() => pointAt(part)}
                      onBlur={() => setIsPaused(false)}
                      className={`rounded border-b-2 px-[.18em] transition-colors ${
                        part === activePart ? 'role-1 border-role bg-tint text-role' : 'border-line'
                      }`}
                    >
                      {text}
                    </button>
                  ) : (
                    <span key={index}>{text}</span>
                  ),
                )}
              </p>
            </div>
            <div className="grid gap-4 md:grid-cols-2">
              <div className="card">
                <h2 className="mb-2.5 min-h-[50px] text-[17px] leading-normal">{example.answer}</h2>
                <BarList rows={example.rows.map(([name, value]) => ({ name, value }))} format={formatMoney} nameWidth={104} />
              </div>
              <div className="card px-3.5">
                <div className="flex items-center justify-between px-1.5 pb-2.5">
                  <strong className="font-semibold">SQL</strong>
                  <span className="tag role-1">Checked</span>
                </div>
                <SqlLines lines={example.sql} activePart={activePart} className="text-[12.5px]" />
              </div>
            </div>
          </div>
        </div>
        <p className="mt-4 text-center text-[13px] text-quiet">Point at an underlined word to see the SQL it becomes.</p>
      </div>
    </section>
  )
}

/** Four steps that show how the verifier catches a wrong query. */
function QueryCheck() {
  const [step, setStep] = useState(CHECK_STEPS[0])
  return (
    <section id="how" className={`${WIDTH} pt-[88px]`}>
      <h2 className={`${SECTION_TITLE} max-w-[24ch]`}>Every query is checked before it runs</h2>
      <p className="mt-3 mb-7 max-w-[60ch] text-base text-quiet">
        SQL can run without an error and still answer the wrong question. A second AI agent compares each query with what you
        asked and corrects it.
      </p>
      <div className="card grid overflow-hidden p-0 md:grid-cols-2">
        <div className="flex flex-col gap-1 p-3">
          {CHECK_STEPS.map((item, index) => (
            <button
              key={item.name}
              type="button"
              className={`nav-item lg:min-h-14 min-h-14 ${item === step ? 'active' : ''}`}
              aria-pressed={item === step}
              onClick={() => setStep(item)}
            >
              <span className="grid size-[26px] shrink-0 place-items-center rounded-full border border-current text-[13px]">
                {index + 1}
              </span>
              {item.name}
            </button>
          ))}
        </div>
        <div className="flex min-h-[310px] min-w-0 flex-col gap-3.5 bg-ground p-[26px]" aria-live="polite">
          <span className={`tag role-${step.role} self-start`}>{step.tag}</span>
          <h3 className="text-xl">{step.heading}</h3>
          <div className="card p-3"><SqlLines lines={step.sql} /></div>
          <p className="text-quiet">{step.text}</p>
        </div>
      </div>
    </section>
  )
}

function Features() {
  return (
    <section id="features" className={`${WIDTH} pt-[88px]`}>
      <h2 className={`${SECTION_TITLE} mb-7`}>What your team gets</h2>
      <div className="cells sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon, title, text }) => (
          <article key={title} className="px-6 py-[26px]">
            <span className="text-accent"><Icon name={icon} size={22} strokeWidth={1.8} /></span>
            <h3 className="mt-4 mb-2 text-[17px]">{title}</h3>
            <p className="text-quiet">{text}</p>
          </article>
        ))}
      </div>
    </section>
  )
}
