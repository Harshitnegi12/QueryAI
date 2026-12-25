import { create } from 'zustand'

const SHOWN_FOR = 3200
const SHOWN_WITH_UNDO = 6000
let timer

/** One short message at the bottom of the page, with an optional Undo button. */
export const useToast = create((set) => ({
  text: '',
  undo: null,
  say: (text, undo = null) => {
    clearTimeout(timer)
    set({ text, undo })
    timer = setTimeout(() => set({ text: '', undo: null }), undo ? SHOWN_WITH_UNDO : SHOWN_FOR)
  },
  hide: () => set({ text: '', undo: null }),
}))
