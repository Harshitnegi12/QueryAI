import { useState } from 'react'
import { useResetPassword } from '../api/admin.js'
import { errorMessage } from '../api/client.js'
import PasswordField from './PasswordField.jsx'

/** For an employee who forgot the password or is locked out after wrong attempts. */
export default function NewPasswordForm({ employee, onClose }) {
  const [password, setPassword] = useState('')
  const reset = useResetPassword()

  const submit = (event) => {
    event.preventDefault()
    reset.mutate({ id: employee.id, password })
  }

  return (
    <section className="card border-accent">
      <h2>New password for {employee.name}</h2>
      {reset.isSuccess ? (
        <div role="status">
          <p className="mt-1.5 mb-4">
            Done. {employee.name} can log in now with <strong className="font-medium wrap-anywhere">{employee.email}</strong> and
            the password you typed. Tell it to them yourself, it is not sent anywhere.
          </p>
          <button type="button" className="btn btn-primary" onClick={onClose}>Close</button>
        </div>
      ) : (
        <form onSubmit={submit}>
          <p className="mt-1.5 mb-4 text-quiet">The old password stops working, and a lock after wrong attempts ends.</p>
          <div className="max-w-[380px]">
            <PasswordField label="New password, 8 or more" value={password} onChange={setPassword} autoComplete="new-password" minLength={8} maxLength={128} />
          </div>
          {reset.isError && <p className="role-3 mt-3 font-medium text-role" role="alert">{errorMessage(reset.error)}</p>}
          <div className="mt-4 flex flex-wrap gap-3">
            <button type="submit" className="btn btn-primary" disabled={reset.isPending}>Set password</button>
            <button type="button" className="btn btn-quiet" onClick={onClose}>Cancel</button>
          </div>
        </form>
      )}
    </section>
  )
}
