import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { useDataset } from '../stores/datasetStore.js'
import { api } from './client.js'

/** Sales numbers for one year, or for all years when year is null. */
export function useDashboard(year) {
  const { key } = useDataset()
  return useQuery({
    queryKey: ['dashboard', key, year],
    queryFn: async () => (await api.get('/dashboard', { params: { year } })).data,
    placeholderData: keepPreviousData,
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
