import { useState } from 'react'
import { Link } from 'react-router'
import { useRequestAccess } from '../api/auth.js'
import { errorMessage } from '../api/client.js'
import FormPage from '../components/FormPage.jsx'
import PasswordField from '../components/PasswordField.jsx'

export default function RequestAccess() {
  const request = useRequestAccess()
  return (
    <FormPage>
      {request.isSuccess ? <RequestSent {...request.variables} /> : <RequestForm request={request} />}
    </FormPage>
  )
}

function RequestForm({ request }) {
  const [form, setForm] = useState({ name: '', email: '', password: '' })
  const change = (name) => (value) => setForm({ ...form, [name]: value })

  const submit = (event) => {
    event.preventDefault()
    request.mutate(form)
  }

  return (
    <form onSubmit={submit} className="m-auto flex w-full max-w-[380px] flex-col gap-[18px]">
      <div>
        <h1 className="text-[28px]">Sign up</h1>
        <p className="mt-1.5 text-quiet">Your admin checks each new account. You can log in after it is approved.</p>
      </div>
      <div>
        <label className="label" htmlFor="name">Full name</label>
        <input id="name" className="field" autoComplete="name" required maxLength={100} value={form.name} onChange={(event) => change('name')(event.target.value)} />
      </div>
      <div>
        <label className="label" htmlFor="email">Email</label>
        <input id="email" type="email" className="field" autoComplete="username" required maxLength={200} value={form.email} onChange={(event) => change('email')(event.target.value)} />
      </div>
      <PasswordField label="Choose a password, 8 or more characters" value={form.password} onChange={change('password')} autoComplete="new-password" minLength={8} maxLength={128} />
      {request.error && (
        <p role="alert" className="role-3 rounded-lg bg-tint px-4 py-3 font-medium text-role">{errorMessage(request.error)}</p>
      )}
      <button type="submit" className="btn btn-primary min-h-[46px]" disabled={request.isPending}>
        {request.isPending ? 'Sending' : 'Send request'}
      </button>
      <p className="text-[13px] text-quiet">
        Already have an account? <Link to="/login" className="font-medium text-accent underline">Log in</Link>
      </p>
    </form>
  )
}

function RequestSent({ name, email }) {
  return (
    <div className="m-auto flex w-full max-w-[380px] flex-col gap-[18px]" role="status">
      <h1 className="text-[28px]">Request sent</h1>
      <p className="text-quiet">{name}, your admin can now see your request for <strong className="font-medium wrap-anywhere text-ink">{email}</strong>. After they approve it, log in with this email and the password you chose.</p>
      <Link to="/login" className="btn btn-primary min-h-[46px]">Go to login</Link>
    </div>
  )
}
