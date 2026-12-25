import { MONTHS } from '../../data/format.js'
import { percentOf, sumOf } from '../../data/sales.js'
import { useDataset } from '../../stores/datasetStore.js'
import { useHome } from '../../stores/homeStore.js'
import Icon from '../Icon.jsx'

/** A category needs this share of revenue to count, so tiny ones do not win by growing. */
const MIN_SHARE = 5

/** Up to three facts worked out from the numbers on the page. Clicking one filters by it. */
export default function Highlights({ data }) {
  const { filters, toggle } = useHome()
  const { words } = useDataset()
  const facts = [
    !filters.month && filters.year && bestMonth(data),
    !filters.category && fastestCategory(data, filters.year),
    !filters.place && topPlace(data, words.place[0]),
  ].filter(Boolean)
  if (!facts.length) return null

  return (
    <div className="grid grid-cols-1 gap-3 md:grid-cols-3">
      {facts.map(({ title, text, icon, filter, value }) => (
        <button key={title} type="button" className="card flex items-center gap-3.5 py-3.5 text-left transition hover:-translate-y-0.5 hover:border-accent" onClick={() => toggle(filter, value)}>
          <span className="icon-box"><Icon name={icon} /></span>
          <span>
            <span className="block text-[13px] text-quiet">{title}</span>
            <span className="font-semibold">{text}</span>
          </span>
        </button>
      ))}
    </div>
  )
}

function bestMonth({ series }) {
  const best = series.reduce((top, row) => (row.revenue > top.revenue ? row : top))
  const share = percentOf(best.revenue, sumOf(series, 'revenue')).toFixed(0)
  return { title: 'Best month', text: `${MONTHS[best.name - 1]} brought ${share}% of the year`, icon: 'history', filter: 'month', value: best.name }
}

function fastestCategory({ categories, previous_categories: before }, year) {
  const total = sumOf(categories, 'revenue')
  const growing = categories
    .map(({ name, revenue }) => {
      const old = before.find((row) => row.name === name)
      const isBigEnough = percentOf(revenue, total) > MIN_SHARE
      return { name, growth: old && isBigEnough ? percentOf(revenue - old.revenue, old.revenue) : 0 }
    })
    .sort((a, b) => b.growth - a.growth)[0]
  if (!growing || growing.growth < 1) return null
  return { title: 'Fastest growing', text: `${growing.name} grew ${growing.growth.toFixed(0)}% over ${year - 1}`, icon: 'up', filter: 'category', value: growing.name }
}

function topPlace({ places }, word) {
  const [first] = places
  const share = percentOf(first.revenue, sumOf(places, 'revenue')).toFixed(0)
  return { title: `Top ${word}`, text: `${first.name} brings ${share}% of revenue`, icon: 'pin', filter: 'place', value: first.name }
}
