import { useStartTour } from '../hooks/useStartTour.js'

/** The numbered tips of a page, and a way back to the tour. */
export default function HelpTips({ tips }) {
  const startTour = useStartTour()
  return (
    <div>
      <ol className="cells md:grid-cols-3">
        {tips.map((tip, index) => (
          <li key={tip} className="flex gap-3.5">
            <strong className="text-xl leading-tight font-semibold text-accent">{index + 1}</strong>
            {tip}
          </li>
        ))}
      </ol>
      <button type="button" className="btn-link mt-1 px-1" onClick={startTour}>Take the tour of the app</button>
    </div>
  )
}
