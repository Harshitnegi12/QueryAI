import Icon from '../../components/Icon.jsx'
import { Change, MEASURE_FORMATS } from '../../components/home/NumberCards.jsx'
import CountUp from '../../components/motion/CountUp.jsx'
import { measureFormat, measureName, valueOf } from '../../data/sales.js'
import { useDataset } from '../../stores/datasetStore.js'
import { useHome } from '../../stores/homeStore.js'

const CARDS = [
  { measure: 'revenue', icon: 'label', tint: 'blue' },
  { measure: 'orders', icon: 'report', tint: 'violet' },
  { measure: 'customers', icon: 'people', tint: 'green' },
  { measure: 'units', icon: 'music', tint: 'orange' },
]
const BARS_SHOWN = 8

/** Four totals in four colours. Clicking one shows it in the charts below. */
export default function TintCards({ data }) {
  const { measure: chosen, setMeasure } = useHome()
  const { currency, words } = useDataset()
  return (
    <div className="sky-cards">
      {CARDS.map(({ measure, icon, tint }) => (
        <button key={measure} type="button" className={`sky-card sky-${tint}`} aria-pressed={measure === chosen} onClick={() => setMeasure(measure)}>
          <span className="flex items-center gap-2.5 leading-tight font-medium">
            <span className="sky-icon"><Icon name={icon} /></span>
            {measureName(measure, words)}
          </span>
          <span className="sky-number">
            <CountUp value={valueOf(data.totals, measure)} format={MEASURE_FORMATS[measureFormat(measure, currency)]} />
          </span>
          <Change data={data} measure={measure} />
          <MiniBars values={data.series.slice(-BARS_SHOWN).map((row) => valueOf(row, measure))} />
        </button>
      ))}
    </div>
  )
}

function MiniBars({ values }) {
  const highest = Math.max(...values) || 1
  return (
    <span className="sky-mini-bars" aria-hidden="true">
      {values.map((value, index) => <span key={index} style={{ height: `${(value / highest) * 100}%` }} />)}
    </span>
  )
}
