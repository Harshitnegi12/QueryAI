import { useMutation } from '@tanstack/react-query'
import { saveFile } from '../data/download.js'
import { api } from './client.js'

/** Downloads one answer and returns the file name. Options: id, format, sql, chart and table. */
export function useDownloadReport() {
  return useMutation({
    mutationFn: async ({ id, ...params }) => {
      const { data, headers } = await api.get(`/reports/${id}`, { params, responseType: 'blob' })
      const filename = headers['content-disposition'].match(/filename="(.+)"/)[1]
      saveFile(data, filename)
      return filename
    },
  })
}
