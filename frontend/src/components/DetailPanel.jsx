import { useEffect, useRef } from 'react'
import { useNavigate } from 'react-router'
import { useDashboard } from '../api/dashboard.js'
import { useOrder } from '../api/data.js'
import { capitalise, formatCount, formatDate, formatMoney, formatShort, MONTHS } from '../data/format.js'
import { percentOf, sumOf, toBars } from '../data/sales.js'
import { useChat } from '../stores/chatStore.js'
import { useDataset } from '../stores/datasetStore.js'
import { useHome } from '../stores/homeStore.js'
import { usePanel } from '../stores/panelStore.js'
import { useToast } from '../stores/toastStore.js'
import BarList from './BarList.jsx'
import ErrorCard from './ErrorCard.jsx'
import Icon, { categoryIcon } from './Icon.jsx'
import Skeleton from './Skeleton.jsx'
import { StatusTag } from './home/LatestOrders.jsx'

const TOP_SHOWN = 5
/** The list in the summary that holds each kind. */
const LIST_OF = { product: 'products', category: 'categories', place: 'places' }

/** Slides in from the right with one product, city, category or order. Every row opens the next. */
export default function DetailPanel() {
  const { items, back, close } = usePanel()
  const dialog = useRef(null)
  const item = items.at(-1)
  const isOpen = Boolean(item)

  useEffect(() => {
    if (isOpen) dialog.current.showModal()
  }, [isOpen])

  if (!item) return null
  return (
    <dialog
      ref={dialog}
      aria-label="Details"
      className="detail-panel"
      onClose={close}
      onClick={(event) => event.target === dialog.current && dialog.current.close()}
    >
      <div key={items.length} className="flex animate-page flex-col gap-5 px-5 pt-[18px] pb-7">
        {items.length > 1 && <button type="button" className="btn-link -mb-3 self-start" onClick={back}>Back</button>}
        {item.kind === 'order' ? <OrderDetails id={item.id} /> : <SalesDetails {...item} />}
      </div>
    </dialog>
  )
}

function PanelHeader({ icon, title, about }) {
  const close = usePanel((state) => state.close)
  return (
    <header className="flex items-start justify-between gap-3">
      <div className="flex min-w-0 items-center gap-3">
        <span className="icon-box size-11"><Icon name={icon} size={22} /></span>
        <div className="min-w-0">
          <h2 className="text-xl">{title}</h2>
          <p className="text-quiet">{about}</p>
        </div>
      </div>
      <button type="button" className="btn btn-quiet w-11 shrink-0 px-0" aria-label="Close" onClick={close}><Icon name="close" /></button>
    </header>
  )
}

/** A product, category or place: the Home numbers, filtered by it. */
function SalesDetails({ kind, name, year }) {
  const { currency, words, years } = useDataset()
  const open = usePanel((state) => state.open)
  const { data, error, isPending, isPlaceholderData, refetch } = useDashboard({ year, [kind]: name })
  const about = `${capitalise(words[kind][0])}, ${year ?? 'all years'}`
  const row = data?.[LIST_OF[kind]].find((item) => item.name === name)
  const icon = kind === 'place' ? 'pin' : categoryIcon(kind === 'category' ? name : row?.category)

  if (error) return <><PanelHeader icon={icon} title={name} about={about} /><ErrorCard error={error} onRetry={refetch} /></>
  if (isPending || isPlaceholderData) return <><PanelHeader icon={icon} title={name} about={about} /><Skeleton className="h-96" /></>

  const share = percentOf(data.totals.revenue, sumOf(data[LIST_OF[kind]], 'revenue'))
  const numbers = [
    ['Revenue', formatShort(data.totals.revenue, currency)],
    ['Share', `${share.toFixed(1)}%`],
    [capitalise(words.order[1]), formatCount(data.totals.orders)],
  ]
  // A product is split by place. Everything else by product.
  const next = kind === 'product' ? 'place' : 'product'
  const top = toBars(data[LIST_OF[next]], 'revenue').slice(0, TOP_SHOWN)

  return (
    <>
      <PanelHeader icon={icon} title={name} about={about} />
      <dl className="cells grid-cols-3">
        {numbers.map(([title, value]) => (
          <div key={title} className="px-3.5 py-3">
            <dt className="text-[13px] text-quiet">{title}</dt>
            <dd className="text-[19px] font-semibold tabular-nums">{value}</dd>
          </div>
        ))}
      </dl>
      {data.totals.orders === 0 ? (
        <p className="text-quiet">Nothing was sold for this choice.</p>
      ) : (
        <>
          <section>
            <h3 className="mb-2 text-[15px]">Revenue by {year ? 'month' : 'year'}</h3>
            <Columns values={data.series.map((row) => row.revenue)} names={year ? MONTHS : years.map(String)} currency={currency} />
          </section>
          <section>
            <h3 className="mb-1.5 text-[15px]">Top {words[next][1]}</h3>
            <BarList rows={top} format={(value) => formatShort(value, currency)} onPick={(name) => open({ kind: next, name, year })} />
          </section>
          <section>
            <h3 className="mb-1 text-[15px]">Latest {words.order[1]}</h3>
            {data.latest_orders.slice(0, TOP_SHOWN).map((order) => (
              <button key={order.order_id} type="button" className="pick-row" onClick={() => open({ kind: 'order', id: order.order_id })}>
                <span className="min-w-0 flex-1">
                  <span className="block truncate font-medium">{order.customer}</span>
                  <span className="text-[13px] text-quiet">#{order.order_id}, {formatDate(order.day)}</span>
                </span>
                <span className="font-semibold tabular-nums">{formatMoney(order.total, currency)}</span>
              </button>
            ))}
          </section>
        </>
      )}
      <NextSteps kind={kind} name={name} year={year} />
    </>
  )
}

function NextSteps({ kind, name, year }) {
  const { words } = useDataset()
  const close = usePanel((state) => state.close)
  const navigate = useNavigate()
  const goTo = (path) => {
    close()
    navigate(path)
  }
  const filterHome = () => {
    useHome.getState().show({ year, [kind]: name })
    useToast.getState().say(`Home now shows only ${name}`)
    goTo('/dashboard')
  }
  const ask = () => {
    const when = year ? `in ${year}` : 'in all years'
    const question = kind === 'place' ? `Top 5 ${words.product[1]} by revenue ${when} in ${name}` : `Monthly revenue of ${name} ${when}`
    useChat.getState().ask(question)
    goTo('/chat')
  }
  return (
    <div className="flex flex-wrap gap-2">
      <button type="button" className="btn btn-primary" onClick={filterHome}>Filter Home by this</button>
      <button type="button" className="btn btn-quiet" onClick={ask}>Ask about this</button>
    </div>
  )
}

/** Small upright bars, one for each month or year. */
function Columns({ values, names, currency }) {
  const highest = Math.max(...values) || 1
  return (
    <ul className="flex h-[150px] items-stretch gap-1.5">
      {values.map((value, index) => (
        <li key={names[index]} className="group relative flex min-w-0 flex-1 flex-col items-center justify-end" tabIndex={0} aria-label={`${names[index]}: ${formatMoney(value, currency)}`}>
          <strong className="absolute -top-1 z-10 hidden rounded bg-ink px-1.5 text-xs whitespace-nowrap text-ground group-hover:block group-focus:block">{formatShort(value, currency)}</strong>
          <span className="w-full max-w-6 rounded-t bg-bar group-hover:opacity-80" style={{ height: `${(value / highest) * 75}%` }} />
          <span className="mt-1.5 text-[13px] text-quiet">{names.length > 6 ? names[index][0] : names[index]}</span>
        </li>
      ))}
    </ul>
  )
}

const DELIVERY = ['Packed', 'On the way', 'Delivered']
const STEPS_DONE = { Shipped: 2, Delivered: 3 }

function OrderDetails({ id }) {
  const { currency, words } = useDataset()
  const open = usePanel((state) => state.open)
  const { data: order, error, isPending, refetch } = useOrder(id)
  const title = `${capitalise(words.order[0])} #${id}`

  if (error) return <><PanelHeader icon="report" title={title} /><ErrorCard error={error} onRetry={refetch} /></>
  if (isPending) return <><PanelHeader icon="report" title={title} /><Skeleton className="h-80" /></>

  const done = STEPS_DONE[order.status]
  const facts = [
    ['Customer', order.customer],
    [capitalise(words.place[0]), order.place],
    ['Paid by', order.paid_by],
    ['Status', <StatusTag key="status" status={order.status} />],
  ].filter(([, value]) => value)

  return (
    <>
      <PanelHeader icon="report" title={title} about={formatDate(order.day)} />
      {done && (
        <ol className="grid grid-cols-3 gap-1.5">
          {DELIVERY.map((step, index) => (
            <li key={step} className={`text-[13px] ${index < done ? 'font-semibold' : 'text-quiet'}`}>
              <span className={`mb-1.5 block h-1.5 rounded-full ${index < done ? 'bg-bar' : 'bg-line'}`} />
              {step}
            </li>
          ))}
        </ol>
      )}
      <section>
        {order.items.map((item) => (
          <button key={item.name} type="button" className="pick-row" onClick={() => open({ kind: 'product', name: item.product, year: Number(order.day.slice(0, 4)) })}>
            <span className="min-w-0 flex-1">
              <span className="block truncate font-medium">{item.name}</span>
              <span className="text-[13px] text-quiet tabular-nums">{item.units} × {formatMoney(item.price, currency)}</span>
            </span>
            <span className="font-semibold tabular-nums">{formatMoney(item.units * item.price, currency)}</span>
          </button>
        ))}
        <p className="mt-2 flex justify-between border-t border-line pt-3 text-[17px]">
          Total <strong className="font-semibold tabular-nums">{formatMoney(order.total, currency)}</strong>
        </p>
      </section>
      <dl>
        {facts.map(([name, value]) => (
          <div key={name} className="flex justify-between gap-3 border-t border-line py-2">
            <dt className="text-quiet">{name}</dt>
            <dd className="font-medium">{value}</dd>
          </div>
        ))}
      </dl>
    </>
  )
}
