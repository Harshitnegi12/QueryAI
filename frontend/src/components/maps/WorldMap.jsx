import L from 'leaflet'
import 'leaflet/dist/leaflet.css'
import { useEffect, useRef } from 'react'
import { heatColour } from '../../data/heat.js'
import shapes from '../../data/worldMap.json'
import { useTheme } from '../../stores/themeStore.js'
import { makeName, MAP_COLOURS, showFreeNames } from './mapNames.js'

const WORLD = L.latLngBounds([-56, -168], [76, 180])
const EDGE = L.latLngBounds([-75, -200], [85, 210])
const COUNTRY_ZOOM = 5
const OCEANS = [
  ['Pacific Ocean', [-28, -128]], ['Atlantic Ocean', [28, -44]], ['South Atlantic', [-30, -14]],
  ['Indian Ocean', [-26, 78]], ['North Pacific', [32, 162]], ['Arctic Ocean', [74.5, -5]],
]

const nameOf = (shape) => shape.feature.properties.name

/** The box around the biggest part of a country, so far islands do not move its name. */
function mainPart(shape) {
  const parts = shape.feature.geometry.type === 'Polygon' ? [shape.getLatLngs()] : shape.getLatLngs()
  const boxes = parts.map(([outline]) => L.latLngBounds(outline))
  const size = (box) => (box.getEast() - box.getWest()) * (box.getNorth() - box.getSouth())
  return boxes.reduce((best, box) => (size(box) > size(best) ? box : best))
}

/**
 * A map of the world with borders and place names. Countries with sales run from light
 * yellow to red. The shapes come with the app, so it needs no internet. India's border is
 * drawn as India draws it.
 */
export default function WorldMap({ places, values, highest, format, picked, onPick, isSmall }) {
  const box = useRef(null)
  const parts = useRef(null)
  const mode = useTheme((state) => state.mode)
  // The newest click handler, so the map is not built again when it changes.
  const pick = useRef(onPick)
  useEffect(() => { pick.current = onPick }, [onPick])

  useEffect(() => {
    const map = L.map(box.current, {
      preferCanvas: true, scrollWheelZoom: false, zoomControl: !isSmall, dragging: !isSmall, doubleClickZoom: !isSmall,
      zoomSnap: 0.1, minZoom: 0, maxZoom: 7, maxBounds: EDGE, attributionControl: false,
    })
    map.fitBounds(WORLD)

    const all = L.geoJSON(shapes, { style: { weight: 0.8 } }).addTo(map).getLayers()
    const countries = Object.fromEntries(all.map((shape) => [nameOf(shape), shape]))
    places.forEach(({ name }) => countries[name].bindTooltip('', { sticky: true }).on('click', () => pick.current(name)))

    const withSales = places.map(({ name, latitude, longitude }) => ({
      name, label: makeName(name, [latitude, longitude], 'map-name-main'),
    }))
    const others = all
      .filter((shape) => !places.some(({ name }) => name === nameOf(shape)))
      .map((shape) => {
        const area = mainPart(shape)
        const width = () => map.latLngToLayerPoint(area.getNorthEast()).x - map.latLngToLayerPoint(area.getSouthWest()).x
        return { name: nameOf(shape), label: makeName(nameOf(shape), area.getCenter(), 'map-name-country'), width }
      })
    const oceans = OCEANS.map(([name, at]) => ({ name, label: makeName(name, at, 'map-name-sea') }))
    const showNames = () => showFreeNames(map, isSmall ? withSales : [...withSales, ...oceans, ...others])
    map.on('zoomend', showNames)
    showNames()

    parts.current = { map, countries }
    return () => map.remove()
  }, [places, mode, isSmall])

  useEffect(() => {
    const { countries } = parts.current
    const colours = MAP_COLOURS[mode]
    Object.values(countries).forEach((shape) => shape.setStyle({ fillColor: colours.land, fillOpacity: 1, color: colours.border, weight: 0.8 }))
    places.forEach(({ name }) => {
      const value = values[name] ?? 0
      if (value) countries[name].setStyle({ fillColor: heatColour(value, highest) })
      countries[name].setTooltipContent(`${name}: ${format(value)}`)
    })
    if (countries[picked]) countries[picked].setStyle({ color: mode === 'day' ? '#141c18' : '#ffffff', weight: 2.6 }).bringToFront()
  })

  // Follow the picked country: move closer to it, or back to the whole world.
  useEffect(() => {
    if (isSmall) return
    const { map, countries } = parts.current
    const place = places.find(({ name }) => name === picked)
    if (!place) {
      map.flyToBounds(WORLD, { duration: 0.6 })
      return
    }
    const zoom = map.getBoundsZoom(mainPart(countries[picked])) - 0.6
    map.flyTo([place.latitude, place.longitude], Math.min(zoom, COUNTRY_ZOOM), { duration: 0.6 })
  }, [picked, isSmall, places, mode])

  return (
    <div
      ref={box}
      role="region"
      aria-label="World map with sales by country"
      className={`sales-map w-full rounded-lg ${isSmall ? 'aspect-[1.75]' : 'aspect-[1.75] min-h-[230px]'}`}
    />
  )
}
