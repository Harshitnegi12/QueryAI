import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client.js'

export function useMySessions() {
  return useQuery({
    queryKey: ['sessions'],
    queryFn: async () => (await api.get('/activity/me/sessions', { params: { limit: 200 } })).data,
    staleTime: 0,
  })
}

/** Saves the details that employees fill in themselves. */
export function useSaveProfile() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (form) => (await api.put('/auth/profile', form)).data,
    onSuccess: (user) => queryClient.setQueryData(['user'], user),
  })
}

export function useChangePassword() {
  return useMutation({
    mutationFn: (form) => api.post('/auth/password', form),
  })
}
