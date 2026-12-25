import { createElement } from 'react'
import { useDesign } from '../stores/designStore.js'

/** Draws a part the way the chosen design does, or with `fallback` when it has no own version. */
export default function DesignPart({ name, fallback, ...props }) {
  const part = useDesign((state) => state.parts[name])
  return createElement(part ?? fallback, props)
}
