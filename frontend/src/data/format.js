const usd = new Intl.NumberFormat('en-US', { style: 'currency', currency: 'USD' })
const count = new Intl.NumberFormat('en-US')

export const formatMoney = (value) => usd.format(value ?? 0)
export const formatCount = (value) => count.format(value ?? 0)

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** '2025-03' becomes 'Mar'. A plain year stays as it is. */
export function formatPeriod(period) {
  const month = period.split('-')[1]
  return month ? MONTHS[Number(month) - 1] : period
}

/** Shows one value the way the backend says its column should look. */
export function formatValue(value, format) {
  if (value === null || value === undefined) return '-'
  if (format === 'money') return formatMoney(value)
  if (format === 'number') return formatCount(value)
  return String(value)
}

/** 'total_revenue' and 'TotalRevenue' become 'Total revenue'. */
export function formatColumn(name) {
  const words = name.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}
