import { Link } from 'react-router'
import Logo from '../components/Logo.jsx'

export default function NotFound() {
  return (
    <main className="mx-auto flex min-h-screen max-w-xl flex-col items-start justify-center gap-5 p-6">
      <Logo />
      <h1 className="text-[28px]">We could not find that page</h1>
      <p className="text-quiet">Check the address, or go back to the home page.</p>
      <Link to="/" className="btn btn-primary">Go to home page</Link>
    </main>
  )
}
