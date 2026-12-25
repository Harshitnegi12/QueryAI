import axios from 'axios'

export const api = axios.create({ baseURL: '/api' })

/** Turns any request error into one clear sentence. */
export function errorMessage(error) {
  const detail = error.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (error.response?.status === 422) return 'Please check what you typed and try again.'
  return 'QueryAI cannot reach its server. Check that the backend is running, then try again.'
}
