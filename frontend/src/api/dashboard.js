import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useDataset } from '../stores/datasetStore.js'
import { api } from './client.js'

/** Sales for the picked year, month, category, place and product. Left out means everything. */
export function useDashboard(filters) {
  const { key } = useDataset()
  return useQuery({
    queryKey: ['dashboard', key, filters],
    queryFn: async () => (await api.get('/dashboard', { params: filters })).data,
    placeholderData: keepPreviousData,
    staleTime: Infinity,
  })
}

/** Which "Get started" steps the employee has finished. */
export function useProgress() {
  return useQuery({
    queryKey: ['progress'],
    queryFn: async () => (await api.get('/activity/me/progress')).data,
    staleTime: 0,
  })
}
