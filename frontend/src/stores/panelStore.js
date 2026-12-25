import { create } from 'zustand'

/**
 * The detail panel on the right. Items look like { kind: 'product', name, year } or
 * { kind: 'order', id }. Opening one from inside the panel adds it, so Back works.
 */
export const usePanel = create((set) => ({
  items: [],
  open: (item) => set((state) => ({ items: [...state.items, item] })),
  back: () => set((state) => ({ items: state.items.slice(0, -1) })),
  close: () => set({ items: [] }),
}))
