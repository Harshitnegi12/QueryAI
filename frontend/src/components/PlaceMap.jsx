import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import { formatMoney, formatTick } from '../data/format.js'

const TILES = 'https://tile.openstreetmap.org/{z}/{x}/{y}.png'
const CREDIT = '&copy; <a href="https://www.openstreetmap.org/copyright">OpenStreetMap</a> contributors'

/** From low to high revenue: light yellow, yellow, orange, dark orange, red. */
const COLOURS = ['#ffe680', '#ffc02e', '#ff8f1f', '#e4570c', '#c4161c']
const MIN_RADIUS = 9
const MAX_RADIUS = 26

/** Square roots keep the small places apart, because a few big ones lead by far. */
const strength = (revenue, highest) => Math.sqrt(revenue / highest)
const levelOf = (revenue, highest) =>
  Math.min(COLOURS.length - 1, Math.floor(strength(revenue, highest) * COLOURS.length))

/** A street map with one circle for each place. Bigger and redder means more revenue. */
export default function PlaceMap({ places, currency, selected, onSelect }) {
  const box = useRef(null)
  const map = useRef(null)
  const circles = useRef({})

  useEffect(() => {
    const highest = Math.max(...places.map((row) => row.revenue))
    const current = L.map(box.current, { scrollWheelZoom: false, worldCopyJump: true, minZoom: 2, maxZoom: 12, zoomSnap: 0.5 })
    L.tileLayer(TILES, { attribution: CREDIT }).addTo(current)
    current.fitBounds(L.latLngBounds(places.map((row) => [row.latitude, row.longitude])), { padding: [16, 16] })

    // Big circles go first, so a small one next to them stays on top.
    circles.current = Object.fromEntries(places.map(({ place, latitude, longitude, revenue }) => {
      const circle = L.circleMarker([latitude, longitude], {
        radius: MIN_RADIUS + strength(revenue, highest) * (MAX_RADIUS - MIN_RADIUS),
        fillColor: COLOURS[levelOf(revenue, highest)],
        fillOpacity: 0.85,
      })
      circle.bindTooltip(`${place}: ${formatMoney(revenue, currency)}`).on('click', () => onSelect(place)).addTo(current)
      return [place, circle]
    }))
    map.current = current
    return () => current.remove()
  }, [places, currency, onSelect])

  useEffect(() => {
    for (const [place, circle] of Object.entries(circles.current)) {
      const isSelected = place === selected
      circle.setStyle({ color: isSelected ? '#1a1a1a' : '#5f2a06', weight: isSelected ? 4 : 1 })
      if (isSelected) map.current.panInside(circle.getLatLng(), { padding: [50, 50] })
    }
  }, [selected, places])

  return <div ref={box} className="place-map h-[clamp(340px,62vh,560px)] rounded-lg border border-line" role="region" aria-label="Map of revenue by place" />
}

/** What the colours mean, with the revenue where each one starts. */
export function MapKey({ places, currency }) {
  const highest = Math.max(...places.map((row) => row.revenue))
  return (
    <div className="mt-3" aria-label="Colours from low to high revenue">
      <p className="mb-1.5 text-[13px] font-medium">Revenue, low to high</p>
      <ul className="grid grid-cols-5 gap-0.5 text-[12.5px] text-quiet">
        {COLOURS.map((colour, level) => (
          <li key={colour}>
            <span className="mb-1 block h-3" style={{ background: colour }} />
            {level === 0 ? 'Up to' : 'From'} {formatTick((((level || 1) / COLOURS.length) ** 2) * highest, currency)}
          </li>
        ))}
      </ul>
    </div>
  )
}
