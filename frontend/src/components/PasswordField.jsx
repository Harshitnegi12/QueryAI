import { useState } from 'react'

/** A password box with a button that shows what was typed. */
export default function PasswordField({ label = 'Password', value, onChange, ...input }) {
  const [isShown, setIsShown] = useState(false)
  return (
    <div>
      <label className="label" htmlFor="password">{label}</label>
      <div className="flex gap-2">
        <input
          id="password"
          type={isShown ? 'text' : 'password'}
          className="field"
          required
          autoCapitalize="none"
          autoCorrect="off"
          spellCheck={false}
          value={value}
          onChange={(event) => onChange(event.target.value)}
          {...input}
        />
        <button type="button" className="btn btn-quiet" onClick={() => setIsShown(!isShown)}>
          {isShown ? 'Hide' : 'Show'}
        </button>
      </div>
    </div>
  )
}
