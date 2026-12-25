import { useReducedMotion, useScroll, useTransform } from 'framer-motion'

const SCROLL_DISTANCE = 900

/** Moves a layer by `distance` pixels while the top of the page scrolls away. */
export function useParallax(distance) {
  const { scrollY } = useScroll()
  const wantsLessMotion = useReducedMotion()
  return useTransform(scrollY, [0, SCROLL_DISTANCE], [0, wantsLessMotion ? 0 : distance])
}
