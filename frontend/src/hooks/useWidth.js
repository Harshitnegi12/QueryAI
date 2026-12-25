import { useEffect, useRef, useState } from 'react'

/** Gives the width of an element, and follows it when the window changes. */
export function useWidth() {
  const element = useRef(null)
  const [width, setWidth] = useState(0)

  useEffect(() => {
    const watcher = new ResizeObserver(([entry]) => setWidth(Math.round(entry.contentRect.width)))
    watcher.observe(element.current)
    return () => watcher.disconnect()
  }, [])

  return [element, width]
}
