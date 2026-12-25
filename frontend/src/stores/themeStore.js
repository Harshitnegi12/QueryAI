import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** Day or night, green or purple. The choice is remembered in this browser. */
export const useTheme = create(
  persist(
    (set) => ({
      mode: 'day', // or 'night'
      palette: 'green', // or 'purple'
      setPalette: (palette) => set({ palette }),
      toggleMode: () => set((state) => ({ mode: state.mode === 'night' ? 'day' : 'night' })),
    }),
    { name: 'queryai-mode' },
  ),
)

function applyTheme({ mode, palette }) {
  Object.assign(document.documentElement.dataset, { mode, palette })
}

applyTheme(useTheme.getState())
useTheme.subscribe(applyTheme)
