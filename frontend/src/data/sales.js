import { capitalise } from './format.js'

export const MEASURES = ['revenue', 'orders', 'units', 'average']
/** Measures that can be added up, so they can be split by product or city. */
export const TOTAL_MEASURES = ['revenue', 'orders', 'units']

/** The four totals of the designs that count customers, with their icons. */
export const SALES_CARDS = [
  { measure: 'revenue', icon: 'label' },
  { measure: 'orders', icon: 'report' },
  { measure: 'customers', icon: 'people' },
  { measure: 'units', icon: 'music' },
]

const PERCENT = 100

export function valueOf(row, measure) {
  if (measure === 'average') return row.orders ? row.revenue / row.orders : 0
  return row[measure]
}

export function measureName(measure, words) {
  if (measure === 'orders') return capitalise(words.order[1])
  if (measure === 'units') return capitalise(words.units)
  if (measure === 'customers') return 'Customers'
  if (measure === 'average') return `Average ${words.order[0]}`
  return 'Revenue'
}

/** INR, USD or number, as the functions in format.js expect. */
export const measureFormat = (measure, currency) =>
  measure === 'revenue' || measure === 'average' ? currency : 'number'

/** Rows as { name, value }, highest first. */
export const toBars = (rows, measure) =>
  rows.map((row) => ({ name: row.name, value: valueOf(row, measure) })).sort((a, b) => b.value - a.value)

/** The change of a total against the year before in percent, or null when there is nothing to compare with. */
export function changeOf(data, measure) {
  const before = data.previous_totals && valueOf(data.previous_totals, measure)
  return before ? percentOf(valueOf(data.totals, measure) - before, before) : null
}

export const percentOf = (part, whole) => (whole ? (part / whole) * PERCENT : 0)
export const sumOf = (rows, measure) => rows.reduce((sum, row) => sum + row[measure], 0)
