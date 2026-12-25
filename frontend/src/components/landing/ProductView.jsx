import { motion, useReducedMotion, useScroll, useTransform } from 'framer-motion'
import { useEffect, useRef, useState } from 'react'
import { formatMoney } from '../../data/format.js'
import { EXAMPLES } from '../../data/landing.js'
import BarList from '../BarList.jsx'
import Segments from '../Segments.jsx'
import SqlLines from '../SqlLines.jsx'

const HIGHLIGHT_SECONDS = 2.6
const MENU_PREVIEW = ['Home', 'Ask a question', 'Make a chart', 'Browse data', 'World map', 'Reports', 'My history']

/**
 * A working preview of the app. It lies back in 3D and stands up while scrolling.
 * The highlighted word and its SQL lines belong together.
 */
export default function ProductView() {
  const panel = useRef(null)
  const wantsLessMotion = useReducedMotion()
  const { scrollYProgress } = useScroll({ target: panel, offset: ['start end', 'start 0.2'] })
  const rotateX = useTransform(scrollYProgress, [0, 1], [wantsLessMotion ? 0 : 18, 0])
  const scale = useTransform(scrollYProgress, [0, 1], [wantsLessMotion ? 1 : 0.93, 1])
  const [example, setExample] = useState(EXAMPLES[0])
  const [activePart, setActivePart] = useState(1)
  const [isPaused, setIsPaused] = useState(false)

  useEffect(() => {
    if (isPaused || wantsLessMotion) return
    const parts = [...new Set(example.words.map(([part]) => part).filter(Boolean))].sort()
    const timer = setInterval(
      () => setActivePart((part) => parts[(parts.indexOf(part) + 1) % parts.length]),
      HIGHLIGHT_SECONDS * 1000,
    )
    return () => clearInterval(timer)
  }, [example, isPaused, wantsLessMotion])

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
      <div ref={panel} className="mx-auto max-w-[1160px] px-6 pt-12 [perspective:1400px]">
        <motion.div
          style={{ rotateX, scale }}
          className="origin-top overflow-hidden rounded-xl border border-line bg-ground shadow-panel lg:grid lg:grid-cols-[190px_minmax(0,1fr)]"
        >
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
        </motion.div>
        <p className="mt-4 text-center text-[13px] text-quiet">Point at an underlined word to see the SQL it becomes.</p>
      </div>
    </section>
  )
}
