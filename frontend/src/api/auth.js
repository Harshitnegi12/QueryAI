import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client.js'
import { useChat } from '../stores/chatStore.js'

const USER_KEY = ['user']

/** Switches the user and forgets everything the previous user had loaded. */
function changeUser(queryClient, user) {
  queryClient.setQueryData(USER_KEY, user)
  useChat.getState().clear()
  queryClient.removeQueries({ predicate: ({ queryKey }) => queryKey[0] !== USER_KEY[0] })
}

/** The logged-in employee, or null when nobody is logged in. */
export function useUser() {
  return useQuery({
    queryKey: USER_KEY,
    queryFn: async () => {
      try {
        return (await api.get('/auth/me')).data
      } catch (error) {
        if (error.response?.status === 401) return null
        throw error
      }
    },
  })
}

export function useLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async (form) => (await api.post('/auth/login', form)).data,
    onSuccess: (user) => changeUser(queryClient, user),
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.post('/auth/logout'),
    onSuccess: () => changeUser(queryClient, null),
  })
}

/** Remembers for this account that the tour was shown. */
export function useFinishTour() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => api.post('/auth/tour-seen'),
    onMutate: () => queryClient.setQueryData(USER_KEY, (user) => ({ ...user, tour_seen: true })),
  })
}

/** Remembers the theme for this account, so it is there on every device. */
export function useSaveTheme() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (theme) => api.put('/auth/theme', { theme }),
    onMutate: (theme) => queryClient.setQueryData(USER_KEY, (user) => ({ ...user, theme })),
  })
}

/** Asks the admin for an account. */
export function useRequestAccess() {
  return useMutation({ mutationFn: (form) => api.post('/access-requests', form) })
}
