import { create } from 'zustand'

/** Whether Quick search is open. */
export const useSearch = create((set) => ({
  isOpen: false,
  open: () => set({ isOpen: true }),
  close: () => set({ isOpen: false }),
}))
