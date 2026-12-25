import { useState } from 'react'
import { useEmployees, useSaveEmployee } from '../../api/admin.js'
import { errorMessage } from '../../api/client.js'
import AccessRequests from '../../components/AccessRequests.jsx'
import EmployeeForm from '../../components/EmployeeForm.jsx'
import ErrorCard from '../../components/ErrorCard.jsx'
import Skeleton from '../../components/Skeleton.jsx'
import { formatDateTime, formatDuration } from '../../data/format.js'

const NEW_EMPLOYEE = {}

export default function Employees() {
  const { data: employees, error, isPending, refetch } = useEmployees()
  const [search, setSearch] = useState('')
  const [editing, setEditing] = useState(null) // NEW_EMPLOYEE, an employee, or null when closed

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
        <button type="button" className="btn btn-primary" onClick={() => setEditing(NEW_EMPLOYEE)}>Add employee</button>
      </div>
      {editing && <EmployeeForm key={editing.id ?? 'new'} employee={editing} onClose={() => setEditing(null)} />}
      {shown.length ? (
        <EmployeeTable employees={shown} onEdit={setEditing} />
      ) : (
        <p className="card text-quiet">No employee matches. Try another name.</p>
      )}
    </>
  )
}

function EmployeeTable({ employees, onEdit }) {
  const save = useSaveEmployee()
  const toggle = (employee) => save.mutate({ ...employee, is_active: !employee.is_active })

  return (
    <div className="card relative overflow-x-auto px-3 py-2">
      {save.isError && <p className="role-3 px-3 py-2 font-medium text-role" role="alert">{errorMessage(save.error)}</p>}
      <table className="table table-stack">
        <thead>
          <tr>
            {['Employee', 'Department', 'Role', 'Last active', 'Last 7 days', 'Account'].map((title) => (
              <th key={title} scope="col">{title}</th>
            ))}
            <th><span className="sr-only">Edit</span></th>
          </tr>
        </thead>
        <tbody>
          {employees.map((employee) => (
            <tr key={employee.id}>
              <td>
                <strong className="font-medium">{employee.name}</strong>
                <span className="block text-[13px] text-quiet">{employee.employee_code}, {employee.email}</span>
              </td>
              <td data-label="Department">{employee.department || '-'}</td>
              <td data-label="Role">{employee.role === 'admin' ? 'Admin' : 'Employee'}</td>
              <td data-label="Last active" className="whitespace-nowrap">{formatDateTime(employee.last_active_at)}</td>
              <td data-label="Last 7 days" className="whitespace-nowrap tabular-nums">{formatDuration(employee.week_seconds)}</td>
              <td data-label="Account">
                <button
                  type="button"
                  className="chip"
                  aria-pressed={employee.is_active}
                  title={employee.is_active ? 'Switch this account off' : 'Switch this account on'}
                  disabled={save.isPending}
                  onClick={() => toggle(employee)}
                >
                  {employee.is_active ? 'Active' : 'Off'}
                </button>
              </td>
              <td><button type="button" className="btn-link" onClick={() => onEdit(employee)}>Edit</button></td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
