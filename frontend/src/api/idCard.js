import { useQuery } from '@tanstack/react-query'
import { api } from './client.js'

/** The secret code in the QR code of the employee's own card. */
export function useCardCode(user) {
  return useQuery({
    queryKey: ['card-code', user.id],
    queryFn: async () => (await api.post('/auth/card-code')).data.code,
    staleTime: Infinity,
  })
}

/** Asks if a scanned card belongs to a current employee. Works without a login. */
export function useVerifyCard(code) {
  return useQuery({
    queryKey: ['verify', code],
    queryFn: async () => (await api.get(`/verify/${encodeURIComponent(code)}`)).data,
    staleTime: 0,
  })
}
