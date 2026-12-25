/** Map colours from low to high: light yellow, yellow, orange, dark orange, red. */
export const HEAT = ['#ffe594', '#ffc04a', '#fb9230', '#e4581b', '#bf1d1d']

/** Square roots keep the small places apart, because a few big ones lead by far. */
export const strength = (value, highest) => (highest ? Math.sqrt(value / highest) : 0)

export const heatColour = (value, highest) =>
  HEAT[Math.min(HEAT.length - 1, Math.floor(strength(value, highest) * HEAT.length))]

/** The amount where a colour starts. */
export const heatStart = (level, highest) => (level / HEAT.length) ** 2 * highest
