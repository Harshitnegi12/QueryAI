import { Link } from 'react-router'
import Demo from '../../components/landing/Demo.jsx'
import More from '../../components/landing/More.jsx'
import ModeButton from '../../components/ModeButton.jsx'
import SkyLogo from './SkyLogo.jsx'
import Waves from './Waves.jsx'

export default function Landing() {
  return (
    <>
      <div className="sky-hero">
        <Waves kind="hero" />
        <header className="mx-auto flex max-w-[1160px] items-center justify-between gap-2 px-6 py-4 max-sm:px-3">
          <SkyLogo />
          <div className="flex items-center gap-2.5">
            <a href="#how" className="top-link mr-3">How it works</a>
            <ModeButton />
            <Link to="/login" className="btn btn-primary">Log in</Link>
          </div>
        </header>
        <section className="mx-auto max-w-[1048px] px-6 pt-[clamp(34px,5vw,60px)] pb-[74px] text-center max-sm:px-3">
          <h1 className="mx-auto max-w-[22ch] animate-rise text-[clamp(34px,5vw,58px)] leading-[1.1] tracking-[-.035em]">
            Answers from your database, in plain English
          </h1>
          <p className="mx-auto mt-[18px] mb-[26px] max-w-[52ch] text-lg text-balance">
            Type a question. QueryAI writes the SQL, checks it, and returns a chart.
          </p>
          <div className="flex flex-wrap justify-center gap-3">
            <Link to="/request-access" className="btn btn-primary min-h-[50px] px-[26px]">Request access</Link>
            <Link to="/login" className="btn btn-quiet min-h-[50px]">Log in</Link>
          </div>
          <div className="sky-demo"><Demo /></div>
          <p className="mt-4 text-[13px]">Real answers from the sample database, saved for this page.</p>
        </section>
      </div>
      <More />
    </>
  )
}
