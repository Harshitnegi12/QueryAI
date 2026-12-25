import { formatCount } from '../../data/format.js'
import { STATS } from '../../data/landing.js'
import CountUp from '../motion/CountUp.jsx'
import Reveal from '../motion/Reveal.jsx'

/** Real sizes of the sample database, counting up when they appear. */
export default function Stats() {
  return (
    <section aria-label="The sample database in numbers" className="mx-auto max-w-[1160px] px-6 pt-[88px]">
      <dl className="grid grid-cols-2 gap-x-6 gap-y-10 lg:grid-cols-4">
        {STATS.map(({ value, name }, index) => (
          <Reveal key={name} delay={index * 0.08} className="flex flex-col-reverse border-l-2 border-accent pl-5">
            <dt className="text-quiet">{name}</dt>
            <dd className="text-[clamp(34px,4.4vw,52px)] leading-tight font-semibold tracking-tight">
              <CountUp value={value} format={formatCount} seconds={1.6} />
            </dd>
          </Reveal>
        ))}
      </dl>
    </section>
  )
}
