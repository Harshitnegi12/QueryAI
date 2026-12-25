import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client.js'

const EMPLOYEES_KEY = ['employees']
const REQUESTS_KEY = ['access-requests']
const CHECK_EVERY = 15_000

export function useEmployees() {
  return useQuery({
    queryKey: EMPLOYEES_KEY,
    queryFn: async () => (await api.get('/admin/employees')).data,
    staleTime: 0,
  })
}

/** Creates an account, or saves changes when the employee has an id. */
export function useSaveEmployee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...details }) =>
      id ? api.put(`/admin/employees/${id}`, details) : api.post('/admin/employees', details),
    onSuccess: () => queryClient.invalidateQueries({ queryKey: EMPLOYEES_KEY }),
  })
}

/** Ends the login of an employee for good. Their activity stays in the log. */
export function useRemoveEmployee() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id) => api.delete(`/admin/employees/${id}`),
    onSettled: () => queryClient.invalidateQueries({ queryKey: EMPLOYEES_KEY }),
  })
}

/** People waiting for an account. Only admins may ask for this list. */
export function useAccessRequests({ enabled = true } = {}) {
  return useQuery({
    enabled,
    queryKey: REQUESTS_KEY,
    queryFn: async () => (await api.get('/admin/access-requests')).data,
    staleTime: 0,
    refetchInterval: CHECK_EVERY,
    refetchOnWindowFocus: true,
  })
}

/** `decision` is "approve" or "reject". */
export function useDecideRequest() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, decision }) => api.post(`/admin/access-requests/${id}/${decision}`),
    onSettled: () => {
      queryClient.invalidateQueries({ queryKey: REQUESTS_KEY })
      queryClient.invalidateQueries({ queryKey: EMPLOYEES_KEY })
    },
  })
}

export function useResetPassword() {
  return useMutation({
    mutationFn: ({ id, password }) => api.post(`/admin/employees/${id}/password`, { password }),
  })
}

/** 24 numbers: how much was done in each hour of the day. */
export function useActivityHours(filters) {
  return useQuery({
    queryKey: ['activity', 'hours', filters],
    queryFn: async () => (await api.get('/admin/activity/hours', { params: filters })).data,
    placeholderData: keepPreviousData,
    staleTime: 0,
  })
}

/** Failed logins are kept apart, because the person may not be an employee. */
export function useActivityLog({ type, ...filters }) {
  const isFailedLogins = type === 'failed_login'
  return useQuery({
    queryKey: ['activity', type, filters],
    queryFn: async () => {
      if (!isFailedLogins) {
        return (await api.get('/admin/activity', { params: { limit: 200, type, ...filters } })).data
      }
      const { data } = await api.get('/admin/activity/failed-logins')
      return data.map((row) => ({
        id: row.id,
        created_at: row.attempted_at,
        employee_name: row.email,
        type: 'failed_login',
        detail: row.browser,
      }))
    },
    placeholderData: keepPreviousData,
    staleTime: 0,
  })
}
