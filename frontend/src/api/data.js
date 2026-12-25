import { useQuery } from '@tanstack/react-query'
import { api } from './client.js'

/** The Chinook data never changes, so each part is loaded once. */
const useChinook = (path) =>
  useQuery({ queryKey: ['chinook', path], queryFn: async () => (await api.get(path)).data, staleTime: Infinity })

export const useCountries = () => useChinook('/maps/countries')
export const useTables = () => useChinook('/explorer/tables')
export const useTable = (name) => useChinook(`/explorer/tables/${name}`)

/** Ready-made sales data: group is country, artist, genre or year. */
export const useSales = (group) => useChinook(`/studio/sales/${group}`)
