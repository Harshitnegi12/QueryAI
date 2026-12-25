import { useState } from 'react'
import { Navigate, useLocation } from 'react-router'
import { useLogin, useUser } from '../api/auth.js'
import { errorMessage } from '../api/client.js'
import BarList from '../components/BarList.jsx'
import Logo from '../components/Logo.jsx'
import ModeButton from '../components/ModeButton.jsx'
import { formatMoney } from '../data/format.js'
import { EXAMPLES } from '../data/landing.js'

const example = EXAMPLES[1]

export default function Login() {
  const { data: user } = useUser()
  const { state } = useLocation()
  if (user) return <Navigate to={state?.from ?? '/dashboard'} replace />

  return (
    <div className="grid min-h-screen bg-card lg:grid-cols-2">
      <main className="flex flex-col gap-7 px-6 py-6 lg:px-7">
        <header className="flex items-center justify-between gap-3">
          <Logo />
          <ModeButton />
        </header>
        <LoginForm />
      </main>
      <aside className="hidden flex-col items-center justify-center gap-6 border-l border-line bg-ground p-12 lg:flex">
        <div className="card w-full max-w-[520px] p-6 shadow-panel">
          <p className="text-[13px] text-quiet">{example.words.map(([, text]) => text).join('')}</p>
          <p className="mt-1.5 mb-4 text-[19px] font-semibold">{example.answer}</p>
          <BarList rows={example.rows.map(([name, value]) => ({ name, value }))} format={formatMoney} nameWidth={104} />
        </div>
        <p className="w-full max-w-[520px] text-quiet">
          Ask in plain English. Every answer comes with its chart, table and the SQL behind it.
        </p>
      </aside>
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
    <form onSubmit={submit} className="m-auto flex w-full max-w-[380px] flex-col gap-[18px]">
      <div>
        <h1 className="text-[28px]">Log in to QueryAI</h1>
        <p className="mt-1.5 text-quiet">Use the work email your admin registered.</p>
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
        <p role="alert" className="role-3 rounded-lg bg-tint px-4 py-3 font-medium text-role">{errorMessage(login.error)}</p>
      )}
      <button type="submit" className="btn btn-primary min-h-[46px]" disabled={login.isPending}>
        {login.isPending ? 'Logging in' : 'Log in'}
      </button>
      <p className="text-[13px] text-quiet">
        Login times and activity are recorded. You can see your own record in Profile. No account? Ask your admin to create
        one.
      </p>
    </form>
  )
}
