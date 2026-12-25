import { useState } from 'react'
import { useOutletContext } from 'react-router'
import { errorMessage } from '../api/client.js'
import { useChangePassword, useMySessions } from '../api/profile.js'
import Avatar from '../components/Avatar.jsx'
import BarList from '../components/BarList.jsx'
import ErrorCard from '../components/ErrorCard.jsx'
import IdCard from '../components/IdCard.jsx'
import ProfileDialog from '../components/ProfileDialog.jsx'
import Skeleton from '../components/Skeleton.jsx'
import ThemeChoices from '../components/ThemeChoices.jsx'
import { formatBrowser, formatDay, formatDuration, formatTime } from '../data/format.js'
import { useStartTour } from '../hooks/useStartTour.js'
import { useHasColours } from '../stores/designStore.js'
import { useTheme } from '../stores/themeStore.js'

const DAYS_SHOWN = 7
const LOGINS_SHOWN = 20

export default function Profile() {
  const { user } = useOutletContext()
  const { data: sessions, error, isPending, refetch } = useMySessions()

  return (
    <>
      <div className="grid grid-cols-1 gap-[18px] lg:grid-cols-2">
        <Details user={user} />
        {isPending && <Skeleton className="h-80" />}
        {error && <ErrorCard error={error} onRetry={refetch} />}
        {sessions && <ActiveHours sessions={sessions} />}
      </div>
      <IdCard user={user} />
      {sessions && <Logins sessions={sessions.slice(0, LOGINS_SHOWN)} />}
      <Appearance />
      <ChangePassword />
    </>
  )
}

function Details({ user }) {
  const [isEditing, setIsEditing] = useState(false)
  const details = [
    ['Employee ID', user.employee_code],
    ['Email', user.email],
    ['Phone', user.phone],
    ['Department', user.department],
    ['Role', user.role === 'admin' ? 'Admin' : 'Employee'],
    ['Joined', user.joining_date && formatDay(user.joining_date)],
  ]
  return (
    <section className="card">
      <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex min-w-0 items-center gap-3">
          <Avatar user={user} className="size-14 shrink-0 rounded-full bg-raised font-semibold" />
          <h2 className="text-xl wrap-anywhere">{user.name}</h2>
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-primary" onClick={() => document.getElementById('id-card').scrollIntoView({ behavior: 'smooth' })}>My ID card</button>
          <button type="button" className="btn btn-quiet" onClick={() => setIsEditing(true)}>Edit profile</button>
        </div>
      </div>
      {isEditing && <ProfileDialog user={user} title="Edit your profile" closeText="Cancel" onClose={() => setIsEditing(false)} />}
      <dl>
        {details.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-4 border-t border-line py-2.5">
            <dt className="text-quiet">{name}</dt>
            <dd className="text-right font-medium break-all">{value || 'Not set'}</dd>
          </div>
        ))}
      </dl>
    </section>
  )
}

/** Active time per day. A login counts for the day it started. */
function ActiveHours({ sessions }) {
  const days = Array.from({ length: DAYS_SHOWN }, (_, index) => {
    const date = new Date()
    date.setDate(date.getDate() - (DAYS_SHOWN - 1 - index))
    const seconds = sessions
      .filter((session) => new Date(session.login_at).toDateString() === date.toDateString())
      .reduce((sum, session) => sum + session.active_seconds, 0)
    return { name: date.toLocaleDateString('en-GB', { weekday: 'long' }), value: seconds }
  })
  const total = days.reduce((sum, day) => sum + day.value, 0)

  return (
    <section className="card">
      <h2>Active time, last 7 days</h2>
      <p className="mt-1 mb-3.5 text-quiet">{formatDuration(total)} in total</p>
      <BarList rows={days} format={formatDuration} nameWidth="96px" />
    </section>
  )
}

function Logins({ sessions }) {
  return (
    <section className="card overflow-x-auto">
      <h2 className="mb-2">Your logins</h2>
      <table className="table table-stack">
        <thead>
          <tr>
            {['Date', 'Login', 'Logout', 'Active time', 'Browser'].map((title) => <th key={title} scope="col">{title}</th>)}
          </tr>
        </thead>
        <tbody>
          {sessions.map((session) => (
            <tr key={session.id}>
              <td data-label="Date" className="whitespace-nowrap">{formatDay(session.login_at)}</td>
              <td data-label="Login">{formatTime(session.login_at)}</td>
              <td data-label="Logout">{session.logout_at ? formatTime(session.logout_at) : 'Not logged out'}</td>
              <td data-label="Active time">{formatDuration(session.active_seconds)}</td>
              <td data-label="Browser" className="whitespace-nowrap">{formatBrowser(session.browser)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}

const PALETTES = [
  { value: 'green', name: 'Green' },
  { value: 'purple', name: 'Blue and purple' },
]

function Appearance() {
  const { palette, setPalette } = useTheme()
  const hasColours = useHasColours()
  const startTour = useStartTour()
  return (
    <section className="card">
      <h2>Theme</h2>
      <p className="mt-1 mb-3.5 text-quiet">Saved with your account, so you see it on every device.</p>
      <ThemeChoices className="grid gap-2 md:grid-cols-2 xl:grid-cols-4" />
      {hasColours && (
        <div className="mt-3 flex flex-wrap gap-2" role="group" aria-label="Colour">
          {PALETTES.map(({ value, name }) => (
            <button key={value} type="button" className="chip" aria-pressed={palette === value} onClick={() => setPalette(value)}>{name}</button>
          ))}
        </div>
      )}
      <button type="button" className="btn-link mt-2" onClick={startTour}>Take the tour of the app again</button>
    </section>
  )
}

const EMPTY_FORM = { current_password: '', new_password: '' }

function ChangePassword() {
  const [form, setForm] = useState(EMPTY_FORM)
  const change = useChangePassword()

  const submit = (event) => {
    event.preventDefault()
    change.mutate(form, { onSuccess: () => setForm(EMPTY_FORM) })
  }
  const field = (name, label, autoComplete, minLength) => (
    <label className="flex-[1_1_220px]">
      <span className="label">{label}</span>
      <input
        type="password"
        className="field"
        autoComplete={autoComplete}
        minLength={minLength}
        required
        value={form[name]}
        onChange={(event) => setForm({ ...form, [name]: event.target.value })}
      />
    </label>
  )

  return (
    <section className="card">
      <h2 className="mb-3.5">Change password</h2>
      <form onSubmit={submit} className="flex flex-wrap items-end gap-3">
        {field('current_password', 'Current password', 'current-password')}
        {field('new_password', 'New password, at least 8 characters', 'new-password', 8)}
        <button type="submit" className="btn btn-primary" disabled={change.isPending}>Save password</button>
      </form>
      <p className="mt-3" role="status">
        {change.isSuccess && 'Your password is changed. Other devices have to log in again.'}
        {change.isError && errorMessage(change.error)}
      </p>
    </section>
  )
}
