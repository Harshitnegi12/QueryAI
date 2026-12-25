import { useEffect, useRef } from 'react'

const wantsLessMotion = () => window.matchMedia('(prefers-reduced-motion: reduce)').matches

/** Counts from the last shown number to `value`, once it is on screen. */
export default function CountUp({ value, format, seconds = 0.9 }) {
  const element = useRef(null)
  const shown = useRef(0)

  useEffect(() => {
    const from = shown.current
    let frame
    let start

    const show = (number) => {
      shown.current = number
      element.current.textContent = format(number)
    }
    const count = (now) => {
      start ??= now
      const progress = Math.min((now - start) / (seconds * 1000), 1)
      if (progress === 1) {
        show(value)
        return
      }
      const eased = 1 - (1 - progress) ** 3
      const number = from + (value - from) * eased
      show(Number.isInteger(value) ? Math.round(number) : number)
      frame = requestAnimationFrame(count)
    }
    const watcher = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return
      watcher.disconnect()
      if (wantsLessMotion()) show(value)
      else frame = requestAnimationFrame(count)
    })

    watcher.observe(element.current)
    return () => {
      watcher.disconnect()
      cancelAnimationFrame(frame)
    }
  }, [value, format, seconds])

  return (
    <>
      <span ref={element} className="tabular-nums" aria-hidden="true">{format(0)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  )
}
