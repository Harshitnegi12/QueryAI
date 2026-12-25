import { useState } from 'react'
import { DEMO_STARTS, findDemoAnswer } from '../data/demo.js'

/** The landing demo: a question visitors can change, and its saved answer. */
export function useDemo() {
  const [plan, setPlan] = useState(DEMO_STARTS[0].plan)
  // The role of the word under the pointer, so its SQL lines light up.
  const [pointed, setPointed] = useState(0)
  const starts = DEMO_STARTS.map((start) => ({ value: start.plan, name: start.name }))
  return { plan, setPlan, pointed, setPointed, starts, ...findDemoAnswer(plan) }
}
