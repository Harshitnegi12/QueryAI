import { keepPreviousData, useQuery } from '@tanstack/react-query'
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

/** All places with their position on the map and their all-time totals. */
export const usePlaces = () => useSampleData('/maps/places')
/** Twelve lists of places, one for each month. */
export const usePlacesByMonth = (year) => useSampleData(`/maps/months/${year}`)
export const useOrder = (id) => useSampleData(`/orders/${id}`)
export const useTables = () => useSampleData('/explorer/tables')
export const useTable = (name) => useSampleData(`/explorer/tables/${name}`)

/** The first rows of a table that hold the text. Earlier rows stay until the new ones arrive. */
export function useRows(name, search) {
  const { key } = useDataset()
  return useQuery({
    queryKey: ['sample-data', key, 'rows', name, search],
    queryFn: async () => (await api.get(`/explorer/tables/${name}/rows`, { params: { search } })).data,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  })
}

/** Ready-made sales data. The groups are listed in data/datasets.js. */
export const useSales = (group) => useSampleData(`/studio/sales/${group}`)
