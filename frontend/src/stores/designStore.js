import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DESIGNS, FIRST_DESIGN } from '../designs/index.js'

const find = (id) => DESIGNS.find((design) => design.id === id) ?? find(FIRST_DESIGN)

/** The chosen design with its parts. Only the choice is remembered in this browser. */
export const useDesign = create(
  persist(
    (set) => ({
      id: FIRST_DESIGN,
      parts: {},
      /** Loads the design first, so the old one stays on screen until the new one is ready. */
      choose: async (id) => {
        const design = find(id)
        const { default: parts } = await design.load()
        document.documentElement.dataset.design = design.id
        set({ id: design.id, parts })
      },
    }),
    { name: 'queryai-design', partialize: ({ id }) => ({ id }) },
  ),
)

/** Runs before the first page is drawn. */
export async function loadDesign() {
  const { id, choose } = useDesign.getState()
  await choose(id).catch(() => choose('classic'))
}

/** Whether the green and purple choice works in the chosen design. */
export const useHasColours = () => useDesign(({ id }) => Boolean(find(id).hasColours))
