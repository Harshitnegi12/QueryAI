import { useEffect, useRef, useState } from 'react'
import { drawIdCard, missingDetails, saveCardPdf, saveCardPicture } from '../data/idCard.js'
import ProfileDialog from './ProfileDialog.jsx'

/** Employees make their own ID card here, after every detail is filled in. */
export default function IdCard({ user }) {
  const [isEditing, setIsEditing] = useState(false)
  const [isOpen, setIsOpen] = useState(false)
  const missing = missingDetails(user)

  return (
    <section id="id-card" className="card">
      <h2>Your ID card</h2>
      {missing.length > 0 && (
        <>
          <p className="mt-1 text-quiet">Fill in all your details first, then you can make your card. Still missing:</p>
          <ul className="my-3 flex flex-wrap gap-2">
            {missing.map((name) => <li key={name} className="role-3 rounded-lg bg-tint px-3 py-1.5 font-medium text-role">{name}</li>)}
          </ul>
          <button type="button" className="btn btn-primary" onClick={() => setIsEditing(true)}>Fill in my details</button>
        </>
      )}
      {!missing.length && !isOpen && (
        <>
          <p className="mt-1 mb-3.5 text-quiet">All your details are filled in. Your card is ready to make.</p>
          <button type="button" className="btn btn-primary" onClick={() => setIsOpen(true)}>Make my ID card</button>
        </>
      )}
      {!missing.length && isOpen && <Card user={user} onEdit={() => setIsEditing(true)} />}
      {isEditing && <ProfileDialog user={user} title="Fill in your details" closeText="Cancel" onClose={() => setIsEditing(false)} />}
    </section>
  )
}

function Card({ user, onEdit }) {
  const canvas = useRef(null)
  const [state, setState] = useState('drawing') // then "ready" or "failed"

  useEffect(() => {
    drawIdCard(canvas.current, user).then(() => setState('ready'), () => setState('failed'))
  }, [user])

  return (
    <div className="mt-3.5 flex flex-wrap items-start gap-6">
      <canvas
        ref={canvas}
        role="img"
        aria-label={`ID card of ${user.name}`}
        className={`w-full max-w-[270px] rounded-xl border border-line shadow-panel ${state === 'ready' ? '' : 'hidden'}`}
      />
      <div className="flex max-w-[320px] flex-col items-start gap-3">
        {state === 'failed' ? (
          <p className="role-3 font-medium text-role" role="alert">Your photo could not be loaded. Reload the page and try again.</p>
        ) : (
          <>
            <p className="text-quiet">The PDF has the size of a bank card, 54 by 86 mm. Print it at 100%.</p>
            <button type="button" className="btn btn-primary" disabled={state !== 'ready'} onClick={() => saveCardPdf(canvas.current, user)}>Download PDF</button>
            <button type="button" className="btn btn-quiet" disabled={state !== 'ready'} onClick={() => saveCardPicture(canvas.current, user)}>Download picture</button>
          </>
        )}
        <button type="button" className="btn-link" onClick={onEdit}>Change my details</button>
      </div>
    </div>
  )
}
