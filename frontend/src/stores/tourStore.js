import { create } from 'zustand'

/** Set when the tour is started again from Help or Profile. */
export const useTour = create((set) => ({
  isAsked: false,
  start: () => set({ isAsked: true }),
  stop: () => set({ isAsked: false }),
}))
