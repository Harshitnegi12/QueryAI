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
      short: new Intl.NumberFormat(locale, { ...style, notation: 'compact', maximumFractionDigits: 2 }),
    }]
  }),
)
const count = new Intl.NumberFormat('en-IN')

export const formatMoney = (value, currency) => moneyFormats[currency].full.format(value ?? 0)
export const formatDollars = (value) => formatMoney(value, 'USD')
export const formatCount = (value) => count.format(value ?? 0)

const LAKH = 100_000
/** Short numbers for cards and axes: 1550000 rupees becomes ₹15.5L. Below one lakh, rupees stay whole. Small dollar amounts keep both cents. */
export function formatShort(value, format) {
  if (!(format in CURRENCIES)) return formatCount(value)
  if (format === 'INR' && Math.abs(value) < LAKH) return formatMoney(Math.round(value), format)
  if (format === 'USD' && Math.abs(value) < 1000 && !Number.isInteger(value)) return formatMoney(value, format)
  return moneyFormats[format].short.format(value)
}

export const MONTHS = [
  'January', 'February', 'March', 'April', 'May', 'June',
  'July', 'August', 'September', 'October', 'November', 'December',
]
export const shortMonth = (month) => month.slice(0, 3)

export const capitalise = (text) => text.charAt(0).toUpperCase() + text.slice(1)

/** Text for a table cell or chart value. The backend names the format of each column. */
export function formatValue(value, format) {
  if (value === null || value === undefined) return '-'
  if (format in CURRENCIES) return formatMoney(value, format)
  if (format === 'number') return formatCount(value)
  return String(value)
}

/** 'total_revenue' and 'TotalRevenue' become 'Total revenue'. */
export function formatColumn(name) {
  const words = name.replace(/([a-z])([A-Z])/g, '$1 $2').replaceAll('_', ' ').toLowerCase()
  return capitalise(words)
}

const clock = new Intl.DateTimeFormat('en-GB', { hour: '2-digit', minute: '2-digit' })
const dayMonthYear = new Intl.DateTimeFormat('en-GB', { day: 'numeric', month: 'short', year: 'numeric' })

export const formatTime = (iso) => (iso ? clock.format(new Date(iso)) : '-')

/** '2025-12-22' becomes '22 Dec 2025'. */
export const formatDate = (day) => dayMonthYear.format(new Date(day))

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

/** 'Asha Rao' becomes 'AR'. */
export const initials = (name) => name.split(' ').map((part) => part[0]).join('').slice(0, 2).toUpperCase()

/** 'Good morning, Asha' at the right time of day. */
export function greeting({ name }) {
  const hour = new Date().getHours()
  const part = hour < 12 ? 'morning' : hour < 17 ? 'afternoon' : 'evening'
  return `Good ${part}, ${name.split(' ')[0]}`
}
