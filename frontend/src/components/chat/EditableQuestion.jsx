import { useState } from 'react'

/**
 * A question made of words that can be changed. `editable` holds the plan, its words and
 * the choices for each word. The page can follow the pointed word with `onPoint`.
 */
export default function EditableQuestion({ editable, onChange, onPoint, isBusy = false, className = 'text-[17px] leading-[1.7]' }) {
  const [open, setOpen] = useState(null)
  const { plan, words, changes } = editable
  const isOpen = open !== null && words.some((word) => word.key === open)

  const choose = (change) => {
    setOpen(null)
    onChange({ ...plan, ...change })
  }
  return (
    <div>
      <p className={`font-semibold ${className}`}>
        {words.map(({ text, role, key }, index) =>
          key ? (
            <button
              key={index}
              type="button"
              aria-expanded={open === key}
              className={`rounded border-b-2 px-[.1em] transition-colors hover:bg-side-active ${open === key ? 'border-accent bg-side-active text-accent' : 'border-dashed border-accent'}`}
              onClick={() => setOpen(open === key ? null : key)}
              onMouseEnter={() => onPoint?.(role)}
              onMouseLeave={() => onPoint?.(0)}
            >
              {text}
            </button>
          ) : (
            <span key={index} className="whitespace-pre-wrap">{text}</span>
          ),
        )}
      </p>
      {isOpen && (
        <div className="flex animate-page flex-wrap gap-1.5 pt-3" role="group" aria-label="Change this word">
          {changes[open].map(({ text, change, selected }) => (
            <button key={text} type="button" className="chip min-h-10" aria-pressed={selected} disabled={isBusy} onClick={() => choose(change)}>{text}</button>
          ))}
        </div>
      )}
    </div>
  )
}
