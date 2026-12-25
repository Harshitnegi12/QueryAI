import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Day or night. The choice is remembered in this browser. */
export const useTheme = create(
  persist(
    (set) => ({
      mode: 'day', // or 'night'
      toggleMode: () => set((state) => ({ mode: state.mode === 'night' ? 'day' : 'night' })),
    }),
    { name: 'queryai-mode' },
  ),
)

function applyTheme({ mode }) {
  document.documentElement.dataset.mode = mode
}

applyTheme(useTheme.getState())
useTheme.subscribe(applyTheme)
