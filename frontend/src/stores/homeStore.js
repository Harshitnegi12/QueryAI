import { create } from 'zustand'
import { DATASETS } from '../data/datasets.js'
import { currentDatasetKey } from './datasetStore.js'

const lastYear = () => DATASETS[currentDatasetKey()].years.at(-1)

/** What is picked on Home. It stays while the employee visits other pages. */
export const useHome = create((set) => ({
  filters: { year: lastYear() },
  measure: 'revenue',
  isComparing: true,

  setMeasure: (measure) => set({ measure }),
  toggleComparing: () => set((state) => ({ isComparing: !state.isComparing })),
  /** Picking the same name again removes it. */
  toggle: (name, value) =>
    set(({ filters }) => ({ filters: { ...filters, [name]: filters[name] === value ? undefined : value } })),
  /** A month only makes sense inside one year. */
  setYear: (year) => set(({ filters }) => ({ filters: { ...filters, year, month: year ? filters.month : undefined } })),
  show: (filters) => set({ filters }),
  clear: () => set(({ filters }) => ({ filters: { year: filters.year } })),
  reset: () => set({ filters: { year: lastYear() } }),
}))
