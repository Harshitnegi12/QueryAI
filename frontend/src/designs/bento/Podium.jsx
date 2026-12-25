/** Upright columns, the first one in the strong colour. Rows look like { name, value }. */
export default function Podium({ rows, format, onPick }) {
  const highest = Math.max(...rows.map((row) => row.value)) || 1
  const Column = onPick ? 'button' : 'div'
  return (
    <div className="bento-podium">
      {rows.map(({ name, value }) => (
        <Column key={name} {...(onPick && { type: 'button', onClick: () => onPick(name) })}>
          <strong>{format(value)}</strong>
          <span className="bento-podium-bar"><span style={{ height: `${(value / highest) * 100}%` }} /></span>
          <span className="line-clamp-2">{name}</span>
        </Column>
      ))}
    </div>
  )
}
