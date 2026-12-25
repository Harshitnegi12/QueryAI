import { useQuery } from '@tanstack/react-query'
import { useDataset } from '../stores/datasetStore.js'
import { api } from './client.js'

/** The sample data never changes, so each part is loaded once for each database. */
function useSampleData(path) {
  const { key } = useDataset()
  return useQuery({
    queryKey: ['sample-data', key, path],
    queryFn: async () => (await api.get(path)).data,
    staleTime: Infinity,
  })
}

export const usePlaces = () => useSampleData('/maps/places')
export const useTables = () => useSampleData('/explorer/tables')
export const useTable = (name) => useSampleData(`/explorer/tables/${name}`)

/** Ready-made sales data. The groups are listed in data/datasets.js. */
export const useSales = (group) => useSampleData(`/studio/sales/${group}`)
