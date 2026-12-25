import L from 'leaflet'

/** Used to see if two names would overlap, in pixels. */
const LETTER_WIDTH = 7
const LABEL_HEIGHT = 20

export const MAP_COLOURS = {
  day: { land: '#f7f4ec', neighbours: '#e9e8e3', road: '#ffffff', roadEdge: '#d3ccc0', river: '#a9d3de', border: '#a493ae' },
  night: { land: '#2a302e', neighbours: '#1d2221', road: '#4a524f', roadEdge: '#1a1f1d', river: '#1b3a46', border: '#7d7289' },
}

/** A name on the map. It is not shown until it is added to the map. */
export const makeName = (text, at, className) =>
  L.marker(at, {
    icon: L.divIcon({ html: `<span>${text}</span>`, className: `map-name ${className}`, iconSize: null }),
    interactive: false,
    keyboard: false,
  })

/**
 * Shows as many names as fit without touching. The first names in the list win.
 * With `width`, a function that gives the room in pixels, a name must also fit in there.
 */
export function showFreeNames(map, names) {
  const taken = []
  names.forEach(({ name, label, width }) => {
    const { x, y } = map.latLngToLayerPoint(label.getLatLng())
    const half = (name.length * LETTER_WIDTH) / 2
    const fits = !width || width() > half * 2
    if (fits && taken.every((at) => Math.abs(at.x - x) > at.half + half || Math.abs(at.y - y) > LABEL_HEIGHT)) {
      taken.push({ x, y, half })
      label.addTo(map)
    } else {
      label.remove()
    }
  })
}
