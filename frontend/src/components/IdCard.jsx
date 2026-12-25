import { useEffect, useRef, useState } from 'react'
import { useCardCode } from '../api/idCard.js'
import { drawIdCard, missingDetails, saveCardPdf, saveCardPicture } from '../data/idCard.js'
import ProfileDialog from './ProfileDialog.jsx'

/** Employees get their own ID card here, as soon as every detail is filled in. */
export default function IdCard({ user }) {
  const [isEditing, setIsEditing] = useState(false)
  const missing = missingDetails(user)

  return (
    <section id="id-card" className="card scroll-mt-20">
      <h2>Your ID card</h2>
      {missing.length > 0 ? (
        <>
          <p className="mt-1 text-quiet">Fill in what is missing. Then your card and its Download buttons appear here.</p>
          <ul className="my-3 flex flex-wrap gap-2" aria-label="Still missing">
            {missing.map((name) => <li key={name} className="role-3 rounded-lg bg-tint px-3 py-1.5 font-medium text-role">{name}</li>)}
          </ul>
          <button type="button" className="btn btn-primary" onClick={() => setIsEditing(true)}>Fill in my details</button>
        </>
      ) : (
        <Card user={user} onEdit={() => setIsEditing(true)} />
      )}
      {isEditing && <ProfileDialog user={user} title="Fill in your details" closeText="Cancel" onClose={() => setIsEditing(false)} />}
    </section>
  )
}

function Card({ user, onEdit }) {
  const canvas = useRef(null)
  const { data: code, isError } = useCardCode(user)
  const [state, setState] = useState('drawing') // then "ready" or "failed"

  useEffect(() => {
    if (!code) return
    drawIdCard(canvas.current, user, code).then(() => setState('ready'), () => setState('failed'))
  }, [user, code])

  if (state === 'failed' || isError) {
    return <p className="role-3 mt-2 font-medium text-role" role="alert">Your card could not be made. Reload the page and try again.</p>
  }
  return (
    <div className="mt-3.5 flex flex-wrap items-center gap-x-10 gap-y-5">
      <canvas ref={canvas} role="img" aria-label={`ID card of ${user.name}`} className="w-full max-w-[300px] rounded-2xl border border-line shadow-panel" />
      <div className="w-full max-w-[320px]">
        <p className="text-lg font-semibold">Your card is ready</p>
        <p className="mt-1 mb-4 text-quiet">The PDF is made for printing, in the size of a bank card. Print it at 100%. Anyone who scans the QR code sees that you are an employee.</p>
        <div className="flex flex-col gap-2.5">
          <button type="button" className="btn btn-primary min-h-12" disabled={state !== 'ready'} onClick={() => saveCardPdf(canvas.current, user)}>Download PDF</button>
          <button type="button" className="btn btn-quiet min-h-12" disabled={state !== 'ready'} onClick={() => saveCardPicture(canvas.current, user)}>Download picture</button>
        </div>
        <button type="button" className="btn-link mt-2" onClick={onEdit}>Change my details</button>
      </div>
    </div>
  )
}
