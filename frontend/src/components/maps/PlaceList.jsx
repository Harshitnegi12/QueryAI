import { domMax, LazyMotion, m, MotionConfig } from 'motion/react'
import { heatColour } from '../../data/heat.js'

const MOVE = { duration: 0.45, ease: [0.2, 0.8, 0.2, 1] }

/** Places from high to low. A place glides to its new position when the order changes. */
export default function PlaceList({ rows, highest, format, picked, onPick }) {
  return (
    <LazyMotion features={domMax} strict>
      <MotionConfig reducedMotion="user" transition={MOVE}>
        {rows.map(({ name, value }) => (
          <m.button key={name} layout="position" type="button" className="pick-row min-h-11" aria-pressed={name === picked} onClick={() => onPick(name)}>
            <span className="size-3.5 shrink-0 rounded-full" style={{ background: heatColour(value, highest) }} />
            <span className="flex-1 truncate">{name}</span>
            <span className="font-medium tabular-nums">{format(value)}</span>
          </m.button>
        ))}
      </MotionConfig>
    </LazyMotion>
  )
}
