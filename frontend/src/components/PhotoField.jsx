import { useRef, useState } from 'react'
import { makePhoto } from '../data/photo.js'
import Avatar from './Avatar.jsx'

/** `photo` is undefined for no change, '' for removed, or the new picture as base64 text. */
export default function PhotoField({ user, photo, onChange }) {
  const input = useRef(null)
  const [isWrong, setIsWrong] = useState(false)
  const hasPhoto = photo ?? user.photo_at

  const pick = async (event) => {
    const [file] = event.target.files
    event.target.value = '' // The same file can be picked again.
    if (!file) return
    try {
      onChange(await makePhoto(file))
      setIsWrong(false)
    } catch {
      setIsWrong(true)
    }
  }

  return (
    <div>
      <div className="flex items-center gap-4">
        <div className="size-20 shrink-0 overflow-hidden rounded-full bg-raised text-xl font-semibold">
          {photo ? (
            <img src={`data:image/jpeg;base64,${photo}`} alt="Your new photo" className="size-full object-cover" />
          ) : (
            <Avatar user={photo === '' ? { ...user, photo_at: '' } : user} className="size-full" />
          )}
        </div>
        <div className="flex flex-wrap gap-2">
          <button type="button" className="btn btn-quiet" onClick={() => input.current.click()}>{hasPhoto ? 'Change photo' : 'Add photo'}</button>
          {hasPhoto && <button type="button" className="btn-link px-1" onClick={() => onChange('')}>Remove photo</button>}
          <input ref={input} type="file" accept="image/*" className="hidden" aria-label="Photo" onChange={pick} />
        </div>
      </div>
      {isWrong && <p className="role-3 mt-2 font-medium text-role" role="alert">This photo could not be opened. Please pick a JPG or PNG picture.</p>}
    </div>
  )
}
