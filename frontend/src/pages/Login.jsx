import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { useLogin, useUser } from '../api/auth.js'
import { errorMessage } from '../api/client.js'
import Logo from '../components/Logo.jsx'
import ModeButton from '../components/ModeButton.jsx'

const Word = ({ role, children }) => (
  <span className={`role-${role} inline-block rounded-[.28em] bg-role px-[.28em] text-on-accent`}>{children}</span>
)

export default function Login() {
  const { data: user } = useUser()
  const { state } = useLocation()
  if (user) return <Navigate to={state?.from ?? '/dashboard'} replace />

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      <aside className="hidden flex-col justify-between gap-10 bg-side p-11 text-side-ink lg:flex">
        <Logo />
        <p className="font-display text-[clamp(30px,3.4vw,46px)] leading-[1.4] font-medium tracking-tight">
          Which <Word role={1}>countries</Word> brought the most <Word role={2}>revenue</Word>{' '}
          <span className="whitespace-nowrap">in <Word role={3}>2024</Word>?</span>
        </p>
        <p>One question like this, and the SQL, table and chart come back together.</p>
      </aside>
      <main className="flex items-center justify-center px-6 py-11">
        <LoginForm />
      </main>
    </div>
  )
}

function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [showPassword, setShowPassword] = useState(false)
  const login = useLogin()

  const submit = (event) => {
    event.preventDefault()
    login.mutate({ email, password })
  }

  return (
    <form onSubmit={submit} className="flex w-full max-w-[400px] flex-col gap-[18px]">
      <div className="flex flex-wrap items-center justify-between gap-3">
        <h1 className="text-[38px]">Welcome back</h1>
        <ModeButton />
      </div>
      <div>
        <label className="label" htmlFor="email">Work email</label>
        <input
          id="email"
          type="email"
          className="field"
          autoComplete="username"
          required
          value={email}
          onChange={(event) => setEmail(event.target.value)}
        />
      </div>
      <div>
        <label className="label" htmlFor="password">Password</label>
        <div className="flex gap-2">
          <input
            id="password"
            type={showPassword ? 'text' : 'password'}
            className="field"
            autoComplete="current-password"
            required
            value={password}
            onChange={(event) => setPassword(event.target.value)}
          />
          <button type="button" className="btn btn-quiet" onClick={() => setShowPassword(!showPassword)}>
            {showPassword ? 'Hide' : 'Show'}
          </button>
        </div>
      </div>
      {login.error && (
        <p role="alert" className="role-3 rounded-xl bg-tint px-4 py-3 font-medium text-role">{errorMessage(login.error)}</p>
      )}
      <button type="submit" className="btn btn-primary min-h-[50px]" disabled={login.isPending}>
        {login.isPending ? 'Logging in' : 'Log in'}
      </button>
      <p className="text-[13px] text-quiet">
        Your login time and activity are recorded while you work. You can see your own record in Profile. No account? Ask your
        admin to create one.
      </p>
      <Link to="/" className="btn btn-quiet">Back to home page</Link>
    </form>
  )
}
