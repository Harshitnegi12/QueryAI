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
