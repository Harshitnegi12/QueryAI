import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client.js'

/** The employee's questions, newest first. */
export function useHistory(filters = {}) {
  return useQuery({
    queryKey: ['history', filters],
    queryFn: async () => (await api.get('/history', { params: { limit: 200, ...filters } })).data,
    placeholderData: keepPreviousData,
    staleTime: 0,
  })
}

/** Turns the star of a question on or off. */
export function useStar() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, starred }) => api.put(`/history/${id}/star`, { starred }),
    onSettled: () => queryClient.invalidateQueries({ queryKey: ['history'] }),
  })
}

export function useHistoryStats() {
  return useQuery({
    queryKey: ['history', 'stats'],
    queryFn: async () => (await api.get('/history/stats')).data,
    staleTime: 0,
  })
}

/** One earlier answer with its rows and chart. */
export function useAnswer(id) {
  return useQuery({
    queryKey: ['answer', id],
    queryFn: async () => (await api.get(`/history/${id}`)).data,
    enabled: Boolean(id),
  })
}
