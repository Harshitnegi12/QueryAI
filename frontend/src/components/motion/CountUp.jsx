import { animate, useInView, useReducedMotion } from 'framer-motion'
import { useEffect, useRef } from 'react'

/** Counts from the last shown number to `value`, once it is on screen. */
export default function CountUp({ value, format, seconds = 1.2 }) {
  const element = useRef(null)
  const shown = useRef(0)
  const isInView = useInView(element, { once: true })
  const wantsLessMotion = useReducedMotion()

  useEffect(() => {
    if (!isInView) return
    const show = (number) => {
      shown.current = number
      element.current.textContent = format(number)
    }
    if (wantsLessMotion) {
      show(value)
      return
    }
    const isWhole = Number.isInteger(value)
    const counter = animate(shown.current, value, {
      duration: seconds,
      ease: 'easeOut',
      onUpdate: (number) => show(isWhole ? Math.round(number) : number),
    })
    return () => counter.stop()
  }, [value, format, seconds, isInView, wantsLessMotion])

  return (
    <>
      <span ref={element} className="tabular-nums" aria-hidden="true">{format(0)}</span>
      <span className="sr-only">{format(value)}</span>
    </>
  )
}
