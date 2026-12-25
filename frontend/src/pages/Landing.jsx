import { Link } from 'react-router'
import Icon from '../components/Icon.jsx'
import Hero from '../components/landing/Hero.jsx'
import ProductView from '../components/landing/ProductView.jsx'
import QueryCheck from '../components/landing/QueryCheck.jsx'
import Stats from '../components/landing/Stats.jsx'
import Logo from '../components/Logo.jsx'
import ModeButton from '../components/ModeButton.jsx'
import Spotlight from '../components/motion/Spotlight.jsx'
import { FEATURES, SAMPLE_QUESTIONS } from '../data/landing.js'

const WIDTH = 'mx-auto max-w-[1160px] px-6'

export default function Landing() {
  return (
    <>
      <Header />
      <Hero />
      <ProductView />
      <Stats />
      <QueryCheck />
      <Features />
      <SampleQuestions />
      <section className={`${WIDTH} py-[72px]`}>
        <div className="reveal flex flex-wrap items-center justify-between gap-4 border-t border-line pt-10">
          <div>
            <h2 className="text-2xl">Want to use QueryAI?</h2>
            <p className="mt-1.5 text-quiet">Log in with your work email, or request access and your admin will approve it.</p>
          </div>
          <div className="flex flex-wrap gap-3">
            <Link to="/login" className="btn btn-primary btn-shine min-h-12 px-[22px]">Log in</Link>
            <Link to="/request-access" className="btn btn-quiet min-h-12">Request access</Link>
          </div>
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

/** Stays on top. The thin line shows how far the page is read. */
function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-card">
      <div className={`${WIDTH} flex items-center justify-between gap-2 py-2.5 max-sm:px-3`}>
        <Logo />
        <div className="flex items-center gap-2 md:gap-5">
          <a href="#how" className="top-link">How it works</a>
          <a href="#features" className="top-link">Features</a>
          <ModeButton />
          <Link to="/login" className="btn btn-primary">Log in</Link>
        </div>
      </div>
      <div className="read-progress absolute inset-x-0 -bottom-px h-0.5 origin-left bg-accent" aria-hidden="true" />
    </header>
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
