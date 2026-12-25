import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DATASETS, FIRST_DATASET } from '../data/datasets.js'

/** The chosen database. The choice is remembered in this browser. */
export const useDatasetStore = create(
  persist((set) => ({ key: FIRST_DATASET, choose: (key) => set({ key }) }), { name: 'queryai-dataset' }),
)

export const currentDatasetKey = () => {
  const { key } = useDatasetStore.getState()
  return key in DATASETS ? key : FIRST_DATASET
}

/** The details of the chosen database, with its key. */
export function useDataset() {
  const key = useDatasetStore((state) => (state.key in DATASETS ? state.key : FIRST_DATASET))
  return { key, ...DATASETS[key] }
}
