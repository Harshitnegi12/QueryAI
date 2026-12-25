/** SQL where each line has the colour of the question word it came from. */
export default function SqlLines({ lines, activeRole }) {
  return (
    <div className="overflow-x-auto font-mono text-[13.5px]">
      {lines.map(([role, text]) => {
        const isActive = activeRole && role === activeRole
        const isDimmed = activeRole && role !== activeRole
        return (
          <div
            key={text}
            className={[
              'w-max min-w-full rounded-[7px] px-2.5 py-[3px] whitespace-pre transition',
              role && `role-${role} text-role`,
              isActive && 'bg-tint',
              isDimmed && 'opacity-55',
            ]
              .filter(Boolean)
              .join(' ')}
          >
            {text}
          </div>
        )
      })}
    </div>
  )
}
