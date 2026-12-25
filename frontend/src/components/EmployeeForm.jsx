import { useState } from 'react'
import { useSaveEmployee } from '../api/admin.js'
import { errorMessage } from '../api/client.js'
import PasswordField from './PasswordField.jsx'

const FIELDS = [
  { name: 'name', label: 'Full name', required: true },
  { name: 'email', label: 'Work email', type: 'email', required: true },
  { name: 'employee_code', label: 'Employee ID', required: true },
  { name: 'department', label: 'Department' },
  { name: 'phone', label: 'Phone', type: 'tel' },
  { name: 'joining_date', label: 'Joining date, empty means today', type: 'date' },
]

/** Adds an employee, or edits one when `employee` has an id. */
export default function EmployeeForm({ employee, onClose }) {
  const isNew = !employee.id
  const [form, setForm] = useState({
    name: '', email: '', employee_code: '', department: '', phone: '', joining_date: '', role: 'employee', is_active: true,
    ...employee,
  })
  const [password, setPassword] = useState('')
  const save = useSaveEmployee()
  const change = (name) => (event) => setForm({ ...form, [name]: event.target.value })

  const submit = (event) => {
    event.preventDefault()
    const details = { ...form, joining_date: form.joining_date || null, ...(isNew && { password }) }
    save.mutate(details, { onSuccess: onClose })
  }

  return (
    <section className="card border-accent">
      <h2 className="mb-3.5">{isNew ? 'Add employee' : `Edit ${employee.name}`}</h2>
      <form onSubmit={submit}>
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {FIELDS.map(({ name, label, type = 'text', required }) => (
            <label key={name}>
              <span className="label">{isNew ? label : label.split(',')[0]}</span>
              <input type={type} className="field" autoComplete="off" required={required} value={form[name] ?? ''} onChange={change(name)} />
            </label>
          ))}
          <label>
            <span className="label">Role</span>
            <select className="field" value={form.role} onChange={change('role')}>
              <option value="employee">Employee</option>
              <option value="admin">Admin</option>
            </select>
          </label>
          {isNew && (
            <PasswordField label="First password, 8 or more" value={password} onChange={setPassword} autoComplete="new-password" minLength={8} maxLength={128} />
          )}
        </div>
        {save.isError && <p className="role-3 mt-3 font-medium text-role" role="alert">{errorMessage(save.error)}</p>}
        <div className="mt-4 flex flex-wrap gap-3">
          <button type="submit" className="btn btn-primary" disabled={save.isPending}>{isNew ? 'Create account' : 'Save changes'}</button>
          <button type="button" className="btn btn-quiet" onClick={onClose}>Cancel</button>
        </div>
      </form>
    </section>
  )
}
