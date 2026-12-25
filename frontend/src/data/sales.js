import { capitalise } from './format.js'

export const MEASURES = ['revenue', 'orders', 'units', 'average']
/** Measures that can be added up, so they can be split by product or city. */
export const TOTAL_MEASURES = ['revenue', 'orders', 'units']

const PERCENT = 100

export function valueOf(row, measure) {
  if (measure === 'average') return row.orders ? row.revenue / row.orders : 0
  return row[measure]
}

export function measureName(measure, words) {
  if (measure === 'orders') return capitalise(words.order[1])
  if (measure === 'units') return capitalise(words.units)
  if (measure === 'average') return `Average ${words.order[0]}`
  return 'Revenue'
}

/** INR, USD or number, as the functions in format.js expect. */
export const measureFormat = (measure, currency) =>
  measure === 'revenue' || measure === 'average' ? currency : 'number'

/** Rows as { name, value }, highest first. */
export const toBars = (rows, measure) =>
  rows.map((row) => ({ name: row.name, value: valueOf(row, measure) })).sort((a, b) => b.value - a.value)

export const percentOf = (part, whole) => (whole ? (part / whole) * PERCENT : 0)
export const sumOf = (rows, measure) => rows.reduce((sum, row) => sum + row[measure], 0)
