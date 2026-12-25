import { useState } from 'react'
import { useActivityHours, useActivityLog, useEmployees } from '../../api/admin.js'
import ErrorCard from '../../components/ErrorCard.jsx'
import HoursChart from '../../components/HoursChart.jsx'
import NothingFound from '../../components/NothingFound.jsx'
import Skeleton from '../../components/Skeleton.jsx'
import { formatBrowser, formatDateTime } from '../../data/format.js'
import { ALL_PAGES } from '../../data/pages.js'

const TYPES = {
  login: { name: 'Login', role: 'role-1' },
  logout: { name: 'Logout', role: 'role-1' },
  question: { name: 'Question', role: 'role-2' },
  page_view: { name: 'Page', role: 'role-1' },
  export: { name: 'Export', role: 'role-4' },
  employee_change: { name: 'Employee change', role: 'role-4' },
  password_change: { name: 'Password change', role: 'role-4' },
  failed_login: { name: 'Failed login', role: 'role-3' },
}

function describe({ type, detail }) {
  if (type === 'page_view') return `Opened ${ALL_PAGES.find((page) => page.path === detail)?.name ?? detail}`
  if (type === 'failed_login') return `Wrong email or password, ${formatBrowser(detail)}`
  return detail || '-'
}

export default function ActivityLog() {
  const { data: employees = [] } = useEmployees()
  const [day, setDay] = useState('')
  const [employeeId, setEmployeeId] = useState('')
  const [type, setType] = useState('')

  const clear = () => {
    setDay('')
    setEmployeeId('')
    setType('')
  }

  // Empty choices are left out of the request.
  const filters = Object.fromEntries(
    Object.entries({ date_from: day, date_to: day, employee_id: employeeId, type }).filter(([, value]) => value),
  )
  const isFailedLogins = type === 'failed_login'

  return (
    <>
      <div className="grid items-end gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <label>
          <span className="label">Date</span>
          <input type="date" className="field" disabled={isFailedLogins} value={day} onChange={(event) => setDay(event.target.value)} />
        </label>
        <label>
          <span className="label">Employee</span>
          <select className="field" disabled={isFailedLogins} value={employeeId} onChange={(event) => setEmployeeId(event.target.value)}>
            <option value="">Everyone</option>
            {employees.map(({ id, name }) => <option key={id} value={id}>{name}</option>)}
          </select>
        </label>
        <label>
          <span className="label">Activity</span>
          <select className="field" value={type} onChange={(event) => setType(event.target.value)}>
            <option value="">All activity</option>
            {Object.entries(TYPES).map(([value, { name }]) => <option key={value} value={value}>{name}</option>)}
          </select>
        </label>
        {!isFailedLogins && (
          <a className="btn btn-quiet" href={`/api/admin/activity/export?${new URLSearchParams(filters)}`} download>Export CSV</a>
        )}
      </div>
      {!isFailedLogins && <Hours filters={filters} />}
      <Log filters={isFailedLogins ? { type } : filters} onClear={clear} />
    </>
  )
}

function Hours({ filters }) {
  const { data: hours } = useActivityHours(filters)
  return hours ? <HoursChart hours={hours} /> : null
}

function Log({ filters, onClear }) {
  const { data: rows, error, isPending, refetch } = useActivityLog(filters)
  if (isPending) return <Skeleton className="h-80" />
  if (error) return <ErrorCard error={error} onRetry={refetch} />
  if (!rows.length) return <NothingFound onClear={onClear}>Nothing recorded for this choice.</NothingFound>

  return (
    <div className="card relative overflow-x-auto px-3 py-2">
      <table className="table table-stack">
        <thead>
          <tr>
            {['Time', 'Employee', 'Activity', 'Details'].map((title) => <th key={title} scope="col">{title}</th>)}
          </tr>
        </thead>
        <tbody>
          {rows.map((row) => (
            <tr key={`${row.type}-${row.id}`}>
              <td data-label="Time" className="whitespace-nowrap text-quiet tabular-nums">{formatDateTime(row.created_at)}</td>
              <td data-label="Employee" className="font-medium">{row.employee_name}</td>
              <td data-label="Activity"><span className={`tag ${TYPES[row.type].role}`}>{TYPES[row.type].name}</span></td>
              <td data-label="Details" className="min-w-56">{describe(row)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}
