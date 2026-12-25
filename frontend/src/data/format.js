// Rupees are grouped as lakh and crore, and whole rupees have no decimals.
const CURRENCIES = {
  INR: { locale: 'en-IN', whole: { trailingZeroDisplay: 'stripIfInteger' } },
  USD: { locale: 'en-US', whole: {} },
}
const moneyFormats = Object.fromEntries(
  Object.entries(CURRENCIES).map(([currency, { locale, whole }]) => {
    const style = { style: 'currency', currency }
    return [currency, {
      full: new Intl.NumberFormat(locale, { ...style, ...whole }),
      short: new Intl.NumberFormat(locale, { ...style, notation: 'compact', maximumFractionDigits: 1 }),
    }]
  }),
)
const count = new Intl.NumberFormat('en-IN')

export const formatMoney = (value, currency) => moneyFormats[currency].full.format(value ?? 0)
export const formatRupees = (value) => formatMoney(value, 'INR')
const formatDollars = (value) => formatMoney(value, 'USD')
export const MONEY = { INR: formatRupees, USD: formatDollars }
export const formatCount = (value) => count.format(value ?? 0)

/** Short numbers for chart axes: 1500000 rupees becomes ₹15L. */
export const formatTick = (value, format) =>
  format in CURRENCIES ? moneyFormats[format].short.format(value) : formatCount(value)

const MONTHS = ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']

/** '2025-03' becomes 'Mar'. A plain year stays as it is. */
export function formatPeriod(period) {
  const month = period.split('-')[1]
  return month ? MONTHS[Number(month) - 1] : period
}

/** Shows one value the way the backend says its column should look. */
export function formatValue(value, format) {
  if (value === null || value === undefined) return '-'
  if (format in CURRENCIES) return formatMoney(value, format)
  if (format === 'number') return formatCount(value)
  return String(value)
}

/** 'total_revenue' and 'TotalRevenue' become 'Total revenue'. */
export function formatColumn(name) {
  const words = name.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ').toLowerCase()
  return words.charAt(0).toUpperCase() + words.slice(1)
}

const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })
const dayMonthYear = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export const formatTime = (iso) => (iso ? clock.format(new Date(iso)) : '-')

/** 'Today', 'Yesterday' or '22 Dec 2026'. */
export function formatDay(iso) {
  if (!iso) return '-'
  const date = new Date(iso)
  const yesterday = new Date()
  yesterday.setDate(yesterday.getDate() - 1)
  if (date.toDateString() === new Date().toDateString()) return 'Today'
  if (date.toDateString() === yesterday.toDateString()) return 'Yesterday'
  return dayMonthYear.format(date)
}

export const formatDateTime = (iso) => (iso ? `${formatDay(iso)}, ${formatTime(iso)}` : 'Not yet')

/** 5400 seconds becomes '1h 30m'. */
export function formatDuration(seconds) {
  const minutes = Math.floor(seconds / 60)
  return `${Math.floor(minutes / 60)}h ${String(minutes % 60).padStart(2, '0')}m`
}

/** Turns the long browser text into 'Chrome on Windows'. */
export function formatBrowser(userAgent) {
  const find = (names) => names.find(([key]) => userAgent.includes(key))?.[1]
  const browser = find([['Edg/', 'Edge'], ['OPR/', 'Opera'], ['Firefox/', 'Firefox'], ['Chrome/', 'Chrome'], ['Safari/', 'Safari']])
  const system = find([['Windows', 'Windows'], ['Android', 'Android'], ['iPhone', 'iPhone'], ['Mac OS', 'Mac'], ['Linux', 'Linux']])
  return `${browser ?? 'Unknown browser'}${system ? ` on ${system}` : ''}`
}
