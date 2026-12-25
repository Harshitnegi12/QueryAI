import { useMutation, useQuery } from '@tanstack/react-query'
import { api } from './client.js'

export function useMySessions() {
  return useQuery({
    queryKey: ['sessions'],
    queryFn: async () => (await api.get('/activity/me/sessions', { params: { limit: 200 } })).data,
    staleTime: 0,
  })
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (form) => api.post('/auth/password', form),
  })
}
