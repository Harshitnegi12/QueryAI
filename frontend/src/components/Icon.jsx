const PATHS = {
  home: 'M4 4h7v9H4zM13 4h7v5h-7zM13 11h7v9h-7zM4 15h7v5H4z',
  chat: 'M4 5h16v11H9l-5 4z',
  chart: 'M5 20V10M12 20V4M19 20v-7',
  database: 'M4 6c0-3 16-3 16 0v12c0 3-16 3-16 0zM4 6c0 3 16 3 16 0M4 12c0 3 16 3 16 0',
  pin: 'M12 21s7-6 7-11a7 7 0 0 0-14 0c0 5 7 11 7 11zM12 12a2 2 0 1 0 0-4 2 2 0 0 0 0 4z',
  report: 'M6 3h9l4 4v14H6zM9 12h7M9 16h7',
  history: 'M12 7v5l3 2M4 12a8 8 0 1 0 3-6L4 8M4 4v4h4',
  people:
    'M9 11a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7zM3 20c0-7 12-7 12 0M16 5a3 3 0 0 1 0 6M18 14c2 1 3 3 3 6',
  activity: 'M3 12h4l3-8 4 16 3-8h4',
  logout: 'M9 4H5v16h4M15 8l4 4-4 4M19 12H9',
  help: 'M9 9a3 3 0 1 1 4 3c-1 .5-1 1-1 2M12 17.5v.1M12 22a10 10 0 1 0 0-20 10 10 0 0 0 0 20z',
  sun: 'M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM12 2v2M12 20v2M2 12h2M20 12h2M5 5l1.4 1.4M17.6 17.6L19 19M19 5l-1.4 1.4M6.4 17.6L5 19',
  moon: 'M20 14A8 8 0 1 1 10 4a6.5 6.5 0 0 0 10 10z',
  check: 'M5 13l5 5L20 7',
  next: 'M9 5l7 7-7 7',
  close: 'M6 6l12 12M18 6L6 18',
  up: 'M12 19V5M6 11l6-6 6 6',
  down: 'M12 5v14M6 13l6 6 6-6',
  person: 'M12 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8zM4 21c0-8 16-8 16 0',
  star: 'M12 3l2.7 5.8 6.3.8-4.6 4.4 1.2 6.3L12 17.2 6.4 20.3l1.2-6.3L3 9.6l6.3-.8z',
  search: 'M11 18a7 7 0 1 0 0-14 7 7 0 0 0 0 14zM16 16l5 5',
  play: 'M7 4l13 8-13 8z',
  stop: 'M7 5h3v14H7zM14 5h3v14h-3z',
  phone: 'M7 3h10v18H7zM11 18h2',
  headphones: 'M4 14v-2a8 8 0 0 1 16 0v2M4 14h4v6H4zM16 14h4v6h-4z',
  shirt: 'M8 4l4 2 4-2 5 4-3 3v9H6v-9L3 8z',
  shoe: 'M3 7v10h18c0-4-3-4-6-5l-4-5zM3 17v2h18v-2',
  pot: 'M5 9h14v9a2 2 0 0 1-2 2H7a2 2 0 0 1-2-2zM3 9h18M9 5h6',
  fan: 'M3 5h18v8H3zM6 10h12M7 17v2M12 17v3M17 17v2',
  bottle: 'M9 9h6v12H9zM10 9V5h4M14 5h3',
  basket: 'M4 8h16l-2 12H6zM8 8a4 4 0 0 1 8 0',
  book: 'M4 5c3-1 6-1 8 1 2-2 5-2 8-1v14c-3-1-6-1-8 1-2-2-5-2-8-1zM12 6v14',
  ball: 'M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18zM3 12h18M12 3c4 5 4 13 0 18M12 3c-4 5-4 13 0 18',
  sparkle: 'M12 3l2 6 6 2-6 2-2 6-2-6-6-2 6-2zM19 3v4M17 5h4M5 17v4M3 19h4',
  send: 'M21 3L10 14M21 3l-7 18-4-7-7-4z',
  palette: 'M12 21a9 9 0 1 1 9-9c0 3-2 4-4 4h-2c-2 0-2 2-1 3s0 2-2 2zM7.5 12h.01M10 8h.01M14.5 8h.01M17 11.5h.01',
  menu: 'M5 6h14M5 12h14M5 18h14',
  bolt: 'M13 3L5 14h6l-1 7 8-11h-6z',
  bell: 'M6 10a6 6 0 0 1 12 0c0 6 2 7 2 7H4s2-1 2-7M10 20a2 2 0 0 0 4 0',
  trend: 'M4 17l5-6 4 3 7-8M15 6h5v5',
  trophy: 'M7 4h10v5a5 5 0 0 1-10 0zM7 6H4c0 4 1 5 3 5M17 6h3c0 4-1 5-3 5M12 14v4M8 20h8',
  calendar: 'M4 6h16v14H4zM4 10h16M8 3v4M16 3v4',
  label: 'M4 4h8l8 8-8 8-8-8zM8 8h.01',
  music: 'M9 18V5l11-2v13M9 18a3 3 0 1 1-3-3 3 3 0 0 1 3 3zM20 16a3 3 0 1 1-3-3 3 3 0 0 1 3 3z',
}

const CATEGORY_ICONS = {
  Mobiles: 'phone',
  Electronics: 'headphones',
  Fashion: 'shirt',
  Footwear: 'shoe',
  'Home and Kitchen': 'pot',
  Appliances: 'fan',
  Beauty: 'bottle',
  Grocery: 'basket',
  Books: 'book',
  'Sports and Toys': 'ball',
}
/** The icon of a shop category. Everything else is music. */
export const categoryIcon = (category) => CATEGORY_ICONS[category] ?? 'music'

export default function Icon({ name, size = 20, strokeWidth = 2 }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={strokeWidth}
      strokeLinecap="round"
      strokeLinejoin="round"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d={PATHS[name]} />
    </svg>
  )
}
