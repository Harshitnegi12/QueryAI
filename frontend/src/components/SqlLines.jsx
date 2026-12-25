/** SQL, one line at a time. Lines look like [part, text]; the active part is highlighted. */
export default function SqlLines({ lines, activePart, className = 'text-[13.5px]' }) {
  const colour = (part) => {
    if (!activePart) return ''
    return part === activePart ? 'role-1 bg-tint text-role' : 'text-quiet'
  }
  return (
    <div className={`overflow-x-auto font-mono ${className}`}>
      {lines.map(([part, text], index) => (
        <div
          key={index}
          className={`w-max min-w-full rounded-md px-2.5 py-[3px] whitespace-pre transition-colors ${colour(part)}`}
        >
          {text}
        </div>
      ))}
    </div>
  )
}
