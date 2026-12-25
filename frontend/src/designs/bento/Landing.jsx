import { Link } from 'react-router'
import Icon from '../../components/Icon.jsx'
import Demo from '../../components/landing/Demo.jsx'
import More from '../../components/landing/More.jsx'
import ModeButton from '../../components/ModeButton.jsx'
import BentoLogo from './BentoLogo.jsx'

export default function Landing() {
  return (
    <>
      <div className="bento-land">
        <header className="flex items-center justify-between gap-2">
          <BentoLogo />
          <div className="flex items-center gap-2.5">
            <a href="#how" className="top-link mr-3">How it works</a>
            <ModeButton />
            <Link to="/login" className="btn btn-primary">Log in</Link>
          </div>
        </header>
        <div className="bento-grid">
          <section className="card bento-dark bento-hero bento-8">
            <h1>Answers from your database, in plain English</h1>
            <p>Type a question. QueryAI writes the SQL, checks it, and returns a chart.</p>
            <div className="flex flex-wrap gap-3">
              <Link to="/request-access" className="btn btn-primary min-h-[52px]">Request access</Link>
              <Link to="/login" className="btn bento-ghost min-h-[52px]">Log in</Link>
            </div>
          </section>
          <section className="card bento-hot bento-4 flex animate-rise flex-col justify-center gap-2">
            <Icon name="check" size={34} strokeWidth={2.6} />
            <h2>Checked twice</h2>
            <p>A second AI agent compares each query with your question before it runs.</p>
          </section>
          <section className="card bento-12 bento-demo" aria-label="Try a question"><Demo /></section>
        </div>
      </div>
      <More />
    </>
  )
}
