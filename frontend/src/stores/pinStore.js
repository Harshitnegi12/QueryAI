import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Answers pinned to Home, as { id, question, dataset }. They are remembered in this browser. */
export const usePins = create(
  persist(
    (set) => ({
      pins: [],
      toggle: (pin) =>
        set(({ pins }) => ({
          pins: pins.some(({ id }) => id === pin.id) ? pins.filter(({ id }) => id !== pin.id) : [pin, ...pins],
        })),
    }),
    { name: 'queryai-pins' },
  ),
)
