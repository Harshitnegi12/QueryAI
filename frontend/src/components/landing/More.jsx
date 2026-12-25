import { Link } from 'react-router'
import { FEATURES, SAMPLE_QUESTIONS } from '../../data/landing.js'
import Icon from '../Icon.jsx'
import Spotlight from '../motion/Spotlight.jsx'
import QueryCheck from './QueryCheck.jsx'
import Stats from './Stats.jsx'

const WIDTH = 'mx-auto max-w-[1160px] px-6'

/** The landing page below its first screen. Every design shares it. */
export default function More() {
  return (
    <>
      <Stats />
      <QueryCheck />
      <Features />
      <SampleQuestions />
      <section className={`${WIDTH} py-[72px]`}>
        <div className="reveal flex flex-wrap items-center justify-between gap-4 border-t border-line pt-10">
          <div>
            <h2 className="text-2xl">Want to use QueryAI?</h2>
            <p className="mt-1.5 text-quiet">Sign up and your admin will approve it, or log in with your work email.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/request-access" className="btn btn-primary btn-shine min-h-12 px-[22px]">Sign up</Link>
            <Link to="/login" className="btn btn-quiet min-h-12">Log in</Link>
          </div>
        </div>
      </section>
      <footer className="border-t border-line">
        <p className={`${WIDTH} py-[22px] text-[13px] text-quiet`}>
          QueryAI is a final-year project at KCC ITM. The data is Chinook, a sample database of a music store, filled with famous Indian and world songs. The sales are made up.
        </p>
      </footer>
    </>
  )
}

function Features() {
  return (
    <section id="features" className={`${WIDTH} scroll-mt-16 pt-[88px]`}>
      <h2 className="reveal mb-7 text-[clamp(26px,3vw,34px)]">What your team gets</h2>
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        {FEATURES.map(({ icon, title, text }) => (
          <div key={title} className="reveal">
            <Spotlight className="h-full p-6">
              <span className="text-accent"><Icon name={icon} size={22} strokeWidth={1.8} /></span>
              <h3 className="mt-4 mb-2 text-[17px]">{title}</h3>
              <p className="text-quiet">{text}</p>
            </Spotlight>
          </div>
        ))}
      </div>
    </section>
  )
}

/** A moving row of questions. It stops while the pointer is on it. */
function SampleQuestions() {
  return (
    <section className="pt-[88px]">
      <h2 className={`${WIDTH} mb-6 text-[clamp(26px,3vw,34px)]`}>Questions you can ask</h2>
      <div className="group overflow-hidden">
        <div className="flex w-max animate-marquee group-hover:[animation-play-state:paused] motion-reduce:w-auto">
          {[false, true].map((isCopy) => (
            <ul
              key={String(isCopy)}
              aria-hidden={isCopy}
              className={`flex gap-3 pr-3 motion-reduce:flex-wrap motion-reduce:justify-center motion-reduce:px-6 ${isCopy ? 'motion-reduce:hidden' : ''}`}
            >
              {SAMPLE_QUESTIONS.map((question) => (
                <li key={question} className="rounded-lg border border-line bg-card px-4 py-3 font-medium whitespace-nowrap">{question}</li>
              ))}
            </ul>
          ))}
        </div>
      </div>
    </section>
  )
}
