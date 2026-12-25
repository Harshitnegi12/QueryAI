import { useState } from 'react'
import { useUser } from '../../api/auth.js'
import { useEmployees, useRemoveEmployee, useSaveEmployee } from '../../api/admin.js'
import { errorMessage } from '../../api/client.js'
import Avatar from '../../components/Avatar.jsx'
import AccessRequests from '../../components/AccessRequests.jsx'
import EmployeeForm from '../../components/EmployeeForm.jsx'
import ErrorCard from '../../components/ErrorCard.jsx'
import NewPasswordForm from '../../components/NewPasswordForm.jsx'
import Skeleton from '../../components/Skeleton.jsx'
import { formatDateTime, formatDay, formatDuration } from '../../data/format.js'
import { useToast } from '../../stores/toastStore.js'

const NEW_EMPLOYEE = {}
const GROUPS = [
  { role: 'admin', title: 'Admin' },
  { role: 'employee', title: 'Employees', empty: 'No employees yet. Add one, or approve a sign-up.' },
]
const SMALL_BUTTON = 'btn btn-quiet px-3 text-[13px]'

export default function Employees() {
  const { data: employees, error, isPending, refetch } = useEmployees()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null) // NEW_EMPLOYEE, an employee, or null when closed
  const [locked, setLocked] = useState(null) // The employee who gets a new password.

  const open = (editing, locked) => {
    setEditing(editing)
    setLocked(locked)
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  if (isPending) return <Skeleton className="h-80" />
  if (error) return <ErrorCard error={error} onRetry={refetch} />

  const words = search.trim().toLowerCase()
  const shown = employees.filter((employee) =>
    [employee.name, employee.department, employee.email, employee.employee_code].join(' ').toLowerCase().includes(words),
  )

  return (
    <>
      <AccessRequests />
      <div className="flex flex-wrap gap-3">
        <input
          type="search"
          aria-label="Search employees"
          className="field w-auto flex-[1_1_260px]"
          placeholder="Search by name, email or department"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
        <button type="button" className="btn btn-primary" onClick={() => open(NEW_EMPLOYEE, null)}>Add employee</button>
      </div>
      {editing && <EmployeeForm key={editing.id ?? 'new'} employee={editing} onClose={() => setEditing(null)} />}
      {locked && <NewPasswordForm key={locked.id} employee={locked} onClose={() => setLocked(null)} />}
      {GROUPS.map(({ role, title, empty }) => {
        const people = shown.filter((employee) => employee.role === role)
        if (!people.length && role === 'admin') return null
        return (
          <section key={role} className="card relative overflow-x-auto px-3 py-2">
            <h2 className="px-3 pt-3 pb-1">{title} <span className="font-normal text-quiet">{people.length}</span></h2>
            {people.length ? (
              <EmployeeTable employees={people} onEdit={(employee) => open(employee, null)} onNewPassword={(employee) => open(null, employee)} />
            ) : (
              <p className="px-3 pb-3 text-quiet">{words ? 'No employee matches. Try another name.' : empty}</p>
            )}
          </section>
        )
      })}
    </>
  )
}

function EmployeeTable({ employees, onEdit, onNewPassword }) {
  const { data: user } = useUser()
  const save = useSaveEmployee()
  const remove = useRemoveEmployee()
  const error = save.error ?? remove.error
  const isBusy = save.isPending || remove.isPending
  const [asking, setAsking] = useState(null) // { id, action } while "off" or "remove" waits for a yes

  const setActive = (employee, isActive) => {
    setAsking(null)
    save.mutate({ ...employee, is_active: isActive })
  }
  const removeNow = ({ id, name }) => {
    setAsking(null)
    remove.mutate(id, { onSuccess: () => useToast.getState().say(`${name} is removed`) })
  }

  return (
    <>
      {error && <p className="role-3 px-3 py-2 font-medium text-role" role="alert">{errorMessage(error)}</p>}
      <table className="table table-stack">
        <thead>
          <tr>
            {['Employee', 'Department', 'Joined', 'Last active', 'Last 7 days', 'Account'].map((title) => (
              <th key={title} scope="col">{title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {employees.map((employee) => (
            <tr key={employee.id}>
              <td>
                <div className="flex items-center gap-3">
                  <Avatar user={employee} className="size-10 shrink-0 rounded-full bg-raised text-[13px] font-semibold" />
                  <div className="min-w-0">
                    <strong className="font-medium">{employee.name}</strong>
                    <span className="block text-[13px] wrap-anywhere text-quiet">{employee.employee_code}, {employee.email}</span>
                  </div>
                </div>
                {asking?.id === employee.id ? (
                  <Confirm
                    {...(asking.action === 'remove'
                      ? { question: `Remove ${employee.name}? Their login stops now. Past activity stays in the log.`, yes: 'Yes, remove', onYes: () => removeNow(employee) }
                      : { question: `${employee.name} cannot log in then.`, yes: 'Yes, switch off', onYes: () => setActive(employee, false) })}
                    onNo={() => setAsking(null)}
                  />
                ) : (
                  <div className="mt-2 flex flex-wrap items-center gap-2">
                    <button type="button" className={SMALL_BUTTON} onClick={() => onEdit(employee)}>Edit</button>
                    {employee.id === user?.id ? (
                      <span className="text-[13px] text-quiet">This is you, so it cannot be removed.</span>
                    ) : (
                      <>
                        <button type="button" className={SMALL_BUTTON} onClick={() => onNewPassword(employee)}>New password</button>
                        <button type="button" className={SMALL_BUTTON} disabled={isBusy} onClick={() => (employee.is_active ? setAsking({ id: employee.id, action: 'off' }) : setActive(employee, true))}>
                          {employee.is_active ? 'Switch off' : 'Switch on'}
                        </button>
                        <button type="button" className="btn btn-danger px-3 text-[13px]" disabled={isBusy} onClick={() => setAsking({ id: employee.id, action: 'remove' })}>Remove</button>
                      </>
                    )}
                  </div>
                )}
              </td>
              <td data-label="Department">{employee.department || '-'}</td>
              <td data-label="Joined" className="whitespace-nowrap">{employee.joining_date ? formatDay(employee.joining_date) : '-'}</td>
              <td data-label="Last active" className="whitespace-nowrap">{formatDateTime(employee.last_active_at)}</td>
              <td data-label="Last 7 days" className="whitespace-nowrap tabular-nums">{formatDuration(employee.week_seconds)}</td>
              <td data-label="Account">
                <span className={`font-medium ${employee.is_active ? 'role-4' : 'role-3'} text-role`}>{employee.is_active ? 'On' : 'Switched off'}</span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
    </>
  )
}

/** One question in the row, answered with a yes or by keeping things as they are. */
function Confirm({ question, yes, onYes, onNo }) {
  return (
    <div role="group" aria-label={question} className="mt-2 max-w-[420px]">
      <p className="font-medium">{question}</p>
      <div className="mt-2 flex flex-wrap items-center gap-2">
        <button type="button" className="btn btn-danger px-3 text-[13px]" onClick={onYes}>{yes}</button>
        <button type="button" className={SMALL_BUTTON} onClick={onNo}>Cancel</button>
      </div>
    </div>
  )
}
