import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import { heatColour, strength } from '../../data/heat.js'
import shapes from '../../data/indiaMap.json'
import { useTheme } from '../../stores/themeStore.js'

/** The corners of the area around India that has shapes. */
const INDIA = L.latLngBounds([6.5, 67], [36.5, 96.5])
const EDGE = L.latLngBounds([-2, 55], [44, 110])
const CITY_ZOOM = 6.5
/** State names appear from this zoom on. Further out they would cover each other. */
const STATE_NAMES_ZOOM = 5.5
/** Used to see if two city names would overlap, in pixels. The bigger city keeps its name. */
const LETTER_WIDTH = 7
const LABEL_HEIGHT = 20
/** Longer state names do not fit inside their small states. */
const MAX_STATE_NAME = 18

const COLOURS = {
  day: { land: '#f7f4ec', neighbours: '#e9e8e3', road: '#ffffff', roadEdge: '#d3ccc0', river: '#a9d3de', border: '#a493ae' },
  night: { land: '#2a302e', neighbours: '#1d2221', road: '#4a524f', roadEdge: '#1a1f1d', river: '#1b3a46', border: '#7d7289' },
}

const NAMES_AROUND = [
  ['Pakistan', 29.6, 69.6], ['China', 32.6, 88], ['Nepal', 28.3, 84], ['Bhutan', 27.4, 90.4],
  ['Bangladesh', 24.4, 89.9], ['Myanmar', 21.6, 95.6], ['Sri Lanka', 7.6, 80.7],
]
const SEAS = [['Arabian Sea', 15.2, 69.6], ['Bay of Bengal', 14.8, 86.8], ['Indian Ocean', 6.9, 74]]

const ofKind = (kind) => ({ type: 'FeatureCollection', features: shapes.features.filter((shape) => shape.properties.kind === kind) })

const nameTag = (text, className) =>
  L.divIcon({ html: `<span>${text}</span>`, className: `map-name ${className}`, iconSize: null })

/**
 * A map of India with states, roads, rivers and place names. The shapes come with the app,
 * so it needs no internet and shows the border as India draws it.
 * Bigger and redder circles mean more sales. States are tinted by the total of their cities.
 */
export default function IndiaMap({ places, values, highest, format, picked, onPick, isSmall }) {
  const box = useRef(null)
  const parts = useRef(null)
  const mode = useTheme((state) => state.mode)
  // The newest click handler, so the map is not built again when it changes.
  const pick = useRef(onPick)
  useEffect(() => { pick.current = onPick }, [onPick])

  useEffect(() => {
    const colours = COLOURS[mode]
    const map = L.map(box.current, {
      preferCanvas: true, scrollWheelZoom: false, zoomControl: !isSmall, dragging: !isSmall, doubleClickZoom: !isSmall,
      zoomSnap: 0.1, minZoom: 3, maxZoom: 9, maxBounds: EDGE, attributionControl: false,
    })
    map.fitBounds(INDIA)
    const draw = (kind, style) => L.geoJSON(ofKind(kind), { style, interactive: false }).addTo(map)

    draw('neighbours', { fillColor: colours.neighbours, fillOpacity: 1, color: colours.border, weight: 0.6 })
    draw('india', { fillColor: colours.land, fillOpacity: 1, weight: 0 })
    const states = draw('state', { fillOpacity: 0, color: colours.border, weight: 0.9, dashArray: '4 3' })
    draw('river', { color: colours.river, weight: 1.3 })
    draw('road-minor', { color: colours.road, weight: 1, opacity: 0.8 })
    draw('road-major', { color: colours.roadEdge, weight: 3 })
    draw('road-major', { color: colours.road, weight: 1.7 })
    draw('india', { fill: false, color: colours.border, weight: 1.6 })

    const addName = (text, latitude, longitude, className) =>
      L.marker([latitude, longitude], { icon: nameTag(text, className), interactive: false, keyboard: false })
    NAMES_AROUND.forEach(([text, ...at]) => addName(text, ...at, 'map-name-country').addTo(map))
    SEAS.forEach(([text, ...at]) => addName(text, ...at, 'map-name-sea').addTo(map))
    const stateNames = L.layerGroup()
    states.eachLayer((state) => {
      const { name } = state.feature.properties
      if (name.length > MAX_STATE_NAME) return
      const { lat, lng } = state.getBounds().getCenter()
      addName(name, lat, lng, 'map-name-state').addTo(stateNames)
    })

    // Places arrive with the biggest first, so a small circle stays on top of a big one.
    const cities = places.map(({ name, area, latitude, longitude }) => {
      const circle = L.circleMarker([latitude, longitude], { radius: 0 }).addTo(map).bindTooltip('')
      circle.on('click', () => pick.current(name))
      return { name, area, circle, label: addName(name, latitude, longitude, 'map-name-city') }
    })

    const showNames = () => {
      const taken = []
      cities.forEach(({ name, circle, label }) => {
        const { x, y } = map.latLngToLayerPoint(circle.getLatLng())
        const half = (name.length * LETTER_WIDTH) / 2
        const isFree = taken.every((at) => Math.abs(at.x - x) > at.half + half || Math.abs(at.y - y) > LABEL_HEIGHT)
        if (isFree) {
          taken.push({ x, y, half })
          label.addTo(map)
        } else {
          label.remove()
        }
      })
      if (map.getZoom() >= STATE_NAMES_ZOOM) stateNames.addTo(map)
      else stateNames.remove()
    }
    map.on('zoomend', showNames)
    showNames()

    parts.current = { map, states, cities }
    return () => map.remove()
  }, [places, mode, isSmall])

  useEffect(() => {
    const { states, cities } = parts.current
    const byState = {}
    cities.forEach(({ name, area, circle }) => {
      const value = values[name] ?? 0
      byState[area] = (byState[area] ?? 0) + value
      circle.setRadius(value ? (isSmall ? 4 : 6) + strength(value, highest) * (isSmall ? 9 : 13) : 2)
      circle.setStyle({ fillColor: value ? heatColour(value, highest) : '#9a9a9a', fillOpacity: 0.95, color: '#ffffff', weight: 1.6 })
      circle.setTooltipContent(`${name}: ${format(value)}`)
    })
    const topState = Math.max(...Object.values(byState))
    states.setStyle(({ properties: { name } }) => ({
      fillOpacity: byState[name] ? 0.5 : 0,
      fillColor: heatColour(byState[name] ?? 0, topState),
    }))
  })

  // Follow the picked city: move closer to it, or back to all of India.
  useEffect(() => {
    const { map, cities } = parts.current
    const city = cities.find(({ name }) => name === picked)
    cities.forEach(({ circle }) => circle.setStyle(circle === city?.circle ? { color: '#141c18', weight: 3 } : { color: '#ffffff', weight: 1.6 }))
    if (isSmall) return
    if (city) map.flyTo(city.circle.getLatLng(), Math.max(map.getZoom(), CITY_ZOOM), { duration: 0.6 })
    else map.flyToBounds(INDIA, { duration: 0.6 })
  }, [picked, isSmall, places, mode])

  return (
    <div
      ref={box}
      role="region"
      aria-label="Map of India with sales by city"
      className={`india-map mx-auto aspect-square w-full rounded-lg ${isSmall ? '' : 'max-w-[max(400px,82vh)]'}`}
    />
  )
}
