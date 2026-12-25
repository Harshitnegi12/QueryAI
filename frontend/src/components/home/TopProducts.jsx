import { formatShort } from '../../data/format.js'
import { measureFormat, valueOf } from '../../data/sales.js'
import { useDataset } from '../../stores/datasetStore.js'
import { useHome } from '../../stores/homeStore.js'
import { usePanel } from '../../stores/panelStore.js'
import CardTitle from '../CardTitle.jsx'
import Icon, { categoryIcon } from '../Icon.jsx'

const SHOWN = 5

/** The best products. Clicking one opens its details. */
export default function TopProducts({ rows, measure }) {
  const { filters } = useHome()
  const { currency, words } = useDataset()
  const open = usePanel((state) => state.open)
  const top = rows.toSorted((a, b) => valueOf(b, measure) - valueOf(a, measure)).slice(0, SHOWN)

  return (
    <section className="card">
      <div className="mb-2"><CardTitle icon="trophy" role={3}>Top {words.product[1]}</CardTitle></div>
      {top.map((row) => (
        <button
          key={row.name}
          type="button"
          className="pick-row"
          aria-pressed={filters.product === row.name}
          onClick={() => open({ kind: 'product', name: row.name, year: filters.year })}
        >
          <span className="icon-box product-icon size-9"><Icon name={categoryIcon(row.category)} /></span>
          <span className="min-w-0 flex-1">
            <span className="flex justify-between gap-2.5">
              <span className="truncate font-medium">{row.name}</span>
              <span className="font-semibold tabular-nums">{formatShort(valueOf(row, measure), measureFormat(measure, currency))}</span>
            </span>
            <span className="product-bar mt-1.5 block h-[5px] overflow-hidden rounded-full bg-raised">
              <span className="block h-full bg-bar transition-[width] duration-500" style={{ width: `${(valueOf(row, measure) / valueOf(top[0], measure)) * 100}%` }} />
            </span>
          </span>
        </button>
      ))}
    </section>
  )
}
