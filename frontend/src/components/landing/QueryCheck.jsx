import { useEffect, useRef, useState } from 'react'
import { CHECK_STEPS } from '../../data/landing.js'
import SqlLines from '../SqlLines.jsx'

/** Must match the `lg:motion-safe:` classes below, which pin the section. */
const PINNED = '(min-width: 1024px) and (prefers-reduced-motion: no-preference)'
const isPinned = () => window.matchMedia(PINNED).matches

/**
 * Four steps that show how the verifier catches a wrong query.
 * On a laptop the section stays in place while scrolling moves through the steps.
 * On a phone the steps are changed by tapping them.
 */
export default function QueryCheck() {
  const section = useRef(null)
  const [current, setCurrent] = useState(0)
  const step = CHECK_STEPS[current]

  // Each marker covers a quarter of the section. The one at mid-screen picks the step.
  useEffect(() => {
    const markers = [...section.current.querySelectorAll('[data-step]')]
    const watcher = new IntersectionObserver(
      (entries) => entries.forEach(({ isIntersecting, target }) => isIntersecting && isPinned() && setCurrent(Number(target.dataset.step))),
      { rootMargin: '-50% 0px -50% 0px' },
    )
    markers.forEach((marker) => watcher.observe(marker))
    return () => watcher.disconnect()
  }, [])

  const choose = (index) => {
    if (!isPinned()) {
      setCurrent(index)
      return
    }
    section.current.querySelector(`[data-step="${index}"]`).scrollIntoView({ block: 'center' })
  }

  return (
    <section id="how" ref={section} className="pinned relative pt-[88px] lg:motion-safe:h-[280vh] lg:motion-safe:pt-0">
      <div className="absolute inset-0 -z-10 grid" aria-hidden="true">
        {CHECK_STEPS.map((item, index) => <span key={item.name} data-step={index} />)}
      </div>
      <div className="mx-auto flex max-w-[1160px] flex-col justify-center px-6 lg:motion-safe:sticky lg:motion-safe:top-0 lg:motion-safe:min-h-screen lg:motion-safe:pt-16">
        <h2 className="max-w-[24ch] text-[clamp(26px,3vw,34px)]">Every query is checked before it runs</h2>
        <p className="mt-3 mb-7 max-w-[60ch] text-base text-quiet">
          SQL can run without an error and still answer the wrong question. A second AI agent compares each query with what
          you asked and corrects it.
        </p>
        <div className="card relative grid overflow-hidden p-0 md:grid-cols-2">
          <span className="pinned-progress absolute inset-x-0 top-0 z-10 hidden h-0.5 origin-left bg-accent lg:motion-safe:block" aria-hidden="true" />
          <div className="flex flex-col gap-1 p-3">
            {CHECK_STEPS.map((item, index) => (
              <button
                key={item.name}
                type="button"
                className={`nav-item min-h-14 lg:min-h-14 ${index === current ? 'active' : ''}`}
                aria-pressed={index === current}
                onClick={() => choose(index)}
              >
                <span className="grid size-[26px] shrink-0 place-items-center rounded-full border border-current text-[13px]">
                  {index + 1}
                </span>
                {item.name}
              </button>
            ))}
          </div>
          <div className="min-h-[330px] min-w-0 bg-ground p-[26px]">
            <div key={step.name} className="flex animate-rise flex-col gap-3.5">
              <span className={`tag role-${step.role} self-start`}>{step.tag}</span>
              <h3 className="text-xl">{step.heading}</h3>
              <div className="card p-3"><SqlLines lines={step.sql} /></div>
              <p className="text-quiet">{step.text}</p>
            </div>
          </div>
        </div>
      </div>
    </section>
  )
}
