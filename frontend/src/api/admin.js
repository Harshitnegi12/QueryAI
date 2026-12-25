import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { api } from './client.js'

const EMPLOYEES_KEY = ['employees']
const REQUESTS_KEY = ['access-requests']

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

/** People waiting for an account. */
export function useAccessRequests() {
  return useQuery({
    queryKey: REQUESTS_KEY,
    queryFn: async () => (await api.get('/admin/access-requests')).data,
    staleTime: 0,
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
