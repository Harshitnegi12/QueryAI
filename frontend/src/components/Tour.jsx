import { useCallback, useEffect, useRef, useState } from 'react'
import { useLocation } from 'react-router'
import { useFinishTour } from '../api/auth.js'
import { useTour } from '../stores/tourStore.js'

/** `target` finds the part of Home in every design. The first one on screen is used. */
const STEPS = [
  { target: 'form:has([aria-label="Your question"])', title: 'Ask anything here', text: 'Type a question in plain English. You get a chart, a table and the SQL.' },
  { target: '[aria-label="Year"]', title: 'Pick a year', text: 'Every number and chart on this page changes with it.' },
  { target: '[data-tour="chart"]', title: 'Look closer', text: 'Click a month, an artist or a country. The rest of the page follows.' },
  { target: '[data-tour="search"]', title: 'Find things fast', text: 'Search pages, artists, countries and questions. Ctrl K opens it too.' },
  { target: 'nav[aria-label^="Main"]', title: 'Everything else is here', text: 'Make charts, browse the tables, open the map and download reports.' },
]
const RING_GAP = 6
const CARD = { width: 320, height: 190, gap: 14 }

/** The tour of Home. It starts by itself on the first visit of an account. */
export default function Tour({ user }) {
  const { pathname } = useLocation()
  const { isAsked, stop } = useTour()
  const { mutate: remember } = useFinishTour()
  if (pathname !== '/dashboard' || (user.tour_seen && !isAsked)) return null

  const finish = () => {
    stop()
    if (!user.tour_seen) remember()
  }
  return <TourDialog onFinish={finish} />
}

function TourDialog({ onFinish }) {
  const dialog = useRef(null)
  const nextButton = useRef(null)
  const [index, setIndex] = useState(0)
  const { target, title, text } = STEPS[index]
  const box = useBox(target)
  const isLast = index === STEPS.length - 1

  useEffect(() => {
    dialog.current.showModal()
    nextButton.current.focus()
  }, [])

  return (
    <dialog ref={dialog} className="tour" aria-labelledby="tour-title" onClose={onFinish}>
      {box && <div className="tour-ring" style={box} />}
      <div className="tour-card" style={placeCard(box)}>
        <p className="text-[13px] text-quiet">{index + 1} of {STEPS.length}</p>
        <h2 id="tour-title" className="mt-1 text-lg">{title}</h2>
        <p className="mt-1.5" aria-live="polite">{text}</p>
        <div className="mt-4 flex items-center gap-2">
          <button type="button" className="btn-link mr-auto px-1" onClick={onFinish}>Skip</button>
          {index > 0 && <button type="button" className="btn btn-quiet" onClick={() => setIndex(index - 1)}>Back</button>}
          <button ref={nextButton} type="button" className="btn btn-primary" onClick={() => (isLast ? onFinish() : setIndex(index + 1))}>
            {isLast ? 'Done' : 'Next'}
          </button>
        </div>
      </div>
    </dialog>
  )
}

const findVisible = (target) => [...document.querySelectorAll(target)].find((element) => element.getClientRects().length > 0)

/** Where the ring goes. It follows the part while the page loads, scrolls or changes size. */
function useBox(target) {
  const [box, setBox] = useState(null)
  const measure = useCallback(() => {
    const area = findVisible(target)?.getBoundingClientRect()
    setBox(area ? { left: area.left - RING_GAP, top: area.top - RING_GAP, width: area.width + 2 * RING_GAP, height: area.height + 2 * RING_GAP } : null)
  }, [target])

  useEffect(() => {
    findVisible(target)?.scrollIntoView({ block: 'center' })
    const changes = new ResizeObserver(measure)
    changes.observe(document.body)
    window.addEventListener('scroll', measure, { passive: true })
    window.addEventListener('resize', measure)
    return () => {
      changes.disconnect()
      window.removeEventListener('scroll', measure)
      window.removeEventListener('resize', measure)
    }
  }, [target, measure])
  return box
}

/** Below the ring, above it, beside it, or in the middle when nothing else fits. */
function placeCard(box) {
  const { width, height, gap } = CARD
  const { innerWidth, innerHeight } = window
  const keepInside = (value, size, space) => Math.max(gap, Math.min(value, space - size - gap))
  if (!box) return { left: keepInside((innerWidth - width) / 2, width, innerWidth), top: innerHeight / 3 }

  const left = keepInside(box.left, width, innerWidth)
  const below = box.top + box.height + gap
  if (below + height < innerHeight) return { left, top: below }
  if (box.top - gap - height > 0) return { left, top: box.top - gap - height }
  const beside = box.left + box.width + gap
  if (beside + width < innerWidth) return { left: beside, top: keepInside(box.top + 80, height, innerHeight) }
  return { left, top: innerHeight - height - gap }
}
