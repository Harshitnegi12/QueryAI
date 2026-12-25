import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router'
import { askPlan } from '../api/chat.js'
import { errorMessage } from '../api/client.js'
import { formatMoney, MONTHS } from '../data/format.js'
import { changeOf, percentOf, sumOf } from '../data/sales.js'
import { useDataset } from '../stores/datasetStore.js'
import { useHome } from '../stores/homeStore.js'
import { usePanel } from '../stores/panelStore.js'
import { useToast } from '../stores/toastStore.js'

const topBy = (rows) => rows.reduce((top, row) => (row.revenue > top.revenue ? row : top))

/**
 * What the numbers on Home mean. Every fact is worked out here, no AI writes it.
 * `story` is a sentence in three parts, the middle one is the important number.
 */
export function useInsights(data) {
  const { filters, toggle, setYear } = useHome()
  const { currency, words } = useDataset()
  const open = usePanel((state) => state.open)
  const { year } = filters
  const money = (value) => formatMoney(value, currency)

  const artist = topBy(data.products)
  const place = topBy(data.places)
  const best = topBy(data.series)
  const change = changeOf(data, 'revenue')
  const share = percentOf(place.revenue, sumOf(data.places, 'revenue')).toFixed(0)
  const ending = `${artist.name} is the top ${words.product[0]}.`

  return {
    story: change === null
      ? [`Revenue ${year ? `in ${year}` : 'over all years'} is `, money(data.totals.revenue), `. ${ending}`]
      : [`Revenue ${change < 0 ? 'fell' : 'grew'} by `, `${Math.abs(change).toFixed(1)}%`, ` compared with ${year - 1}. ${ending}`],
    facts: [
      { text: `${artist.name} leads with ${money(artist.revenue)}`, go: () => open({ kind: 'product', name: artist.name, year }) },
      { text: `${place.name} brings ${share}% of revenue, the most of all ${words.place[1]}`, go: () => toggle('place', place.name) },
      year
        ? { text: `${MONTHS[best.name - 1]} is the best month with ${money(best.revenue)}`, go: () => toggle('month', best.name) }
        : { text: `${best.name} is the best year with ${money(best.revenue)}`, go: () => setYear(best.name) },
    ],
  }
}

/** Makes the monthly revenue answer of the chosen year, without the AI, and opens it in Reports. */
export function useOpenReport() {
  const year = useHome((state) => state.filters.year)
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => askPlan({ group: 'month', measure: 'revenue', year: year ?? null }),
    onSuccess: async ({ id }) => {
      await queryClient.invalidateQueries({ queryKey: ['history'] })
      navigate(`/reports?answer=${id}`)
    },
    onError: (error) => useToast.getState().say(errorMessage(error)),
  })
}
