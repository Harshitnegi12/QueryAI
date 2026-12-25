import { useEffect, useRef, useState } from 'react'
import { errorMessage } from '../api/client.js'
import { useSaveProfile } from '../api/profile.js'
import { formatDay } from '../data/format.js'
import { useToast } from '../stores/toastStore.js'
import PhotoField from './PhotoField.jsx'

const FIELDS = [
  { name: 'name', label: 'Full name', autoComplete: 'name', maxLength: 100, required: true },
  { name: 'department', label: 'Department', placeholder: 'For example Sales', autoComplete: 'off', maxLength: 100, required: true },
  { name: 'phone', label: 'Phone (optional)', type: 'tel', autoComplete: 'tel', maxLength: 30 },
]

/** Employees fill in their own details. The email and joining date are only shown. */
export default function ProfileDialog({ user, title, closeText, onClose }) {
  const dialog = useRef(null)
  const [form, setForm] = useState({ name: user.name, department: user.department, phone: user.phone })
  const save = useSaveProfile()

  useEffect(() => {
    dialog.current.showModal()
  }, [])

  const submit = (event) => {
    event.preventDefault()
    save.mutate(form, {
      onSuccess: () => {
        useToast.getState().say('Your profile is saved')
        onClose()
      },
    })
  }

  return (
    <dialog ref={dialog} className="form-dialog" aria-labelledby="profile-title" onClose={onClose}>
      <form onSubmit={submit} className="flex flex-col gap-3.5 p-6">
        <div>
          <h2 id="profile-title" className="text-xl">{title}</h2>
          <p className="mt-1 text-quiet">Your admin sees these details on the Employees page.</p>
        </div>
        <PhotoField user={user} photo={form.photo} onChange={(photo) => setForm({ ...form, photo })} />
        {FIELDS.map(({ name, label, ...input }) => (
          <label key={name}>
            <span className="label">{label}</span>
            <input className="field" {...input} value={form[name]} onChange={(event) => setForm({ ...form, [name]: event.target.value })} />
          </label>
        ))}
        <dl className="grid grid-cols-[auto_1fr] gap-x-4 gap-y-1 text-[13px]">
          <dt className="text-quiet">Email</dt>
          <dd className="wrap-anywhere">{user.email}</dd>
          <dt className="text-quiet">Joined</dt>
          <dd>{user.joining_date ? formatDay(user.joining_date) : 'Not set'}</dd>
        </dl>
        {save.isError && <p className="role-3 font-medium text-role" role="alert">{errorMessage(save.error)}</p>}
        <div className="mt-1 flex flex-wrap gap-3">
          <button type="submit" className="btn btn-primary" disabled={save.isPending}>Save profile</button>
          <button type="button" className="btn btn-quiet" onClick={onClose}>{closeText}</button>
        </div>
      </form>
    </dialog>
  )
}
