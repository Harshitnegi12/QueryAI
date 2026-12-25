import { Link } from 'react-router'
import Hero from '../components/landing/Hero.jsx'
import More from '../components/landing/More.jsx'
import ProductView from '../components/landing/ProductView.jsx'
import Logo from '../components/Logo.jsx'
import ModeButton from '../components/ModeButton.jsx'

export default function Landing() {
  return (
    <>
      <Header />
      <Hero />
      <ProductView />
      <More />
    </>
  )
}

/** Stays on top. The thin line shows how far the page is read. */
function Header() {
  return (
    <header className="sticky top-0 z-20 border-b border-line bg-card">
      <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-2 px-6 py-2.5 max-sm:px-3">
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
