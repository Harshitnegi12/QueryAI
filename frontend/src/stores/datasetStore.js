import { create } from 'zustand'
import { persist } from 'zustand/middleware'
import { DATASETS } from '../data/datasets.js'

/** The chosen database. The choice is remembered in this browser. */
export const useDatasetStore = create(
  persist((set) => ({ key: 'shop', choose: (key) => set({ key }) }), { name: 'queryai-dataset' }),
)

export const currentDatasetKey = () => {
  const { key } = useDatasetStore.getState()
  return key in DATASETS ? key : 'shop'
}

/** The details of the chosen database, with its key. */
export function useDataset() {
  const key = useDatasetStore((state) => (state.key in DATASETS ? state.key : 'shop'))
  return { key, ...DATASETS[key] }
}
