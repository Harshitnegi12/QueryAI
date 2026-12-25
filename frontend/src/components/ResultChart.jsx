import { formatValue } from '../data/format.js'
import BarList from './BarList.jsx'
import TrendChart from './TrendChart.jsx'

/** Draws the chart the backend picked for a result. */
export default function ResultChart({ chart }) {
  const format = (value) => formatValue(value, chart.format)
  if (chart.type === 'number') {
    return <p className="text-[clamp(44px,8vw,72px)] leading-none font-semibold tracking-tight text-accent">{format(chart.rows[0].value)}</p>
  }
  if (chart.type === 'line') {
    return <TrendChart rows={chart.rows} name={chart.measure} format={format} isMoney={chart.format === 'money'} />
  }
  return <BarList rows={chart.rows} format={format} />
}
