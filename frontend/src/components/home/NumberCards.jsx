import { formatShort } from '../../data/format.js'
import { MEASURES, measureFormat, measureName, percentOf, valueOf } from '../../data/sales.js'
import { useDataset } from '../../stores/datasetStore.js'
import { useHome } from '../../stores/homeStore.js'
import Icon from '../Icon.jsx'
import Sparkline from '../Sparkline.jsx'
import CountUp from '../motion/CountUp.jsx'

/** Four totals. Clicking one shows it in the big chart. */
export default function NumberCards({ data }) {
  const { measure, setMeasure } = useHome()
  const { currency, words } = useDataset()
  return (
    <div className="grid grid-cols-2 gap-3 lg:grid-cols-4">
      {MEASURES.map((name) => {
        const format = MEASURE_FORMATS[measureFormat(name, currency)]
        return (
          <button key={name} type="button" className="number-card" aria-pressed={name === measure} onClick={() => setMeasure(name)}>
            <span className="text-quiet">{measureName(name, words)}</span>
            <span className="text-[21px] leading-[1.3] font-semibold tracking-tight sm:text-[27px]">
              <CountUp value={valueOf(data.totals, name)} format={format} />
            </span>
            <Sparkline values={data.series.map((row) => valueOf(row, name))} />
            <Change data={data} measure={name} />
          </button>
        )
      })}
    </div>
  )
}

// These stay the same between renders, so CountUp does not start again.
const MEASURE_FORMATS = {
  INR: (value) => formatShort(value, 'INR'),
  USD: (value) => formatShort(value, 'USD'),
  number: (value) => formatShort(Math.round(value), 'number'),
}

/** The change against the year before, for example +12%. */
function Change({ data, measure }) {
  const { filters } = useHome()
  if (!filters.year) return <span className="text-[13px] text-quiet">All years</span>
  const before = data.previous_totals && valueOf(data.previous_totals, measure)
  if (!before) return <span className="text-[13px] text-quiet">Nothing to compare with</span>

  const change = Math.round(percentOf(valueOf(data.totals, measure) - before, before))
  const isUp = change >= 0
  return (
    <span className="flex flex-wrap items-center gap-x-1.5 text-[13px] text-quiet">
      <span className={`inline-flex items-center gap-1 font-semibold ${isUp ? 'text-accent' : 'text-bad'}`}>
        <Icon name={isUp ? 'up' : 'down'} size={13} strokeWidth={2.6} />
        {isUp ? '+' : ''}{change}%
      </span>
      against {filters.year - 1}
    </span>
  )
}
