import axios from 'axios'
import { currentDatasetKey } from '../stores/datasetStore.js'

export const api = axios.create({ baseURL: '/api' })

// Every request says which database is chosen.
api.interceptors.request.use((config) => {
  config.headers.set('X-Dataset', currentDatasetKey())
  return config
})

/** Turns any request error into one clear sentence. */
export function errorMessage(error) {
  const detail = error.response?.data?.detail
  if (typeof detail === 'string') return detail
  if (error.response?.status === 422) return 'Please check what you typed and try again.'
  return 'QueryAI cannot reach its server. Check that the backend is running, then try again.'
}
