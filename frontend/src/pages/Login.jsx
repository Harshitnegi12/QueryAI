import { useState } from 'react'
import { Link, Navigate, useLocation } from 'react-router'
import { useLogin, useUser } from '../api/auth.js'
import { errorMessage } from '../api/client.js'
import FormPage from '../components/FormPage.jsx'
import PasswordField from '../components/PasswordField.jsx'

export default function Login() {
  const { data: user } = useUser()
  const { state } = useLocation()
  if (user) return <Navigate to={state?.from ?? '/dashboard'} replace />
  return <FormPage><LoginForm /></FormPage>
}

function LoginForm() {
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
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
      <PasswordField value={password} onChange={setPassword} autoComplete="current-password" />
      {login.error && (
        <p role="alert" className="role-3 rounded-lg bg-tint px-4 py-3 font-medium text-role">{errorMessage(login.error)}</p>
      )}
      <button type="submit" className="btn btn-primary min-h-[46px]" disabled={login.isPending}>
        {login.isPending ? 'Logging in' : 'Log in'}
      </button>
      <p className="text-[13px] text-quiet">
        No account? <Link to="/request-access" className="font-medium text-accent underline">Request access</Link>. Login
        times and activity are recorded, and you can see your own record in Profile.
      </p>
    </form>
  )
}
