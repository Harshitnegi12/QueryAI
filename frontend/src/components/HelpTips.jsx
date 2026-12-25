/** The numbered tips of a page. */
export default function HelpTips({ tips }) {
  return (
    <ol className="cells md:grid-cols-3">
      {tips.map((tip, index) => (
        <li key={tip} className="flex gap-3.5">
          <strong className="text-xl leading-tight font-semibold text-accent">{index + 1}</strong>
          {tip}
        </li>
      ))}
    </ol>
  )
}
