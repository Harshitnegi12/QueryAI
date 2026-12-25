import { capitalise, formatDate, formatMoney } from '../../data/format.js'
import { useDataset } from '../../stores/datasetStore.js'
import { usePanel } from '../../stores/panelStore.js'
import CardTitle from '../CardTitle.jsx'

const STATUS_ROLES = { Delivered: 'role-1', Paid: 'role-1', Shipped: 'role-2', Cancelled: 'role-3' }

export function StatusTag({ status }) {
  return <span className={`tag ${STATUS_ROLES[status]}`}>{status}</span>
}

export default function LatestOrders({ orders }) {
  const { currency, words } = useDataset()
  const open = usePanel((state) => state.open)
  const place = capitalise(words.place[0])
  return (
    <section className="card">
      <div className="mb-1.5"><CardTitle icon="report" role={2}>Latest {words.order[1]}</CardTitle></div>
      <table className="table table-stack">
        <thead>
          <tr>
            {[capitalise(words.order[0]), 'Customer', place, 'Date', 'Status'].map((name) => <th key={name} scope="col">{name}</th>)}
            <th scope="col" className="text-right">Total</th>
          </tr>
        </thead>
        <tbody>
          {orders.map((order) => (
            <tr key={order.order_id}>
              <td><button type="button" className="btn-link tabular-nums" onClick={() => open({ kind: 'order', id: order.order_id })}>#{order.order_id}</button></td>
              <td data-label="Customer">{order.customer}</td>
              <td data-label={place}>{order.place}</td>
              <td data-label="Date" className="whitespace-nowrap">{formatDate(order.day)}</td>
              <td data-label="Status"><StatusTag status={order.status} /></td>
              <td data-label="Total" className="text-right font-medium tabular-nums">{formatMoney(order.total, currency)}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </section>
  )
}
