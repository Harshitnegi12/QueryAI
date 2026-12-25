import { create } from 'zustand'
import { persist } from 'zustand/middleware'

/** The colour theme. It is remembered in this browser. */
export const useTheme = create(
  persist(
    (set) => ({
      palette: 'green', // or 'violet'
      mode: 'night', // or 'day'
      toggleMode: () => set((state) => ({ mode: state.mode === 'night' ? 'day' : 'night' })),
      setPalette: (palette) => set({ palette }),
    }),
    { name: 'queryai-theme' },
  ),
)

function applyTheme({ palette, mode }) {
  Object.assign(document.documentElement.dataset, { palette, mode })
}

applyTheme(useTheme.getState())
useTheme.subscribe(applyTheme)
