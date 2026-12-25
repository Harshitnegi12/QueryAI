import { MONTHS, shortMonth } from '../data/format.js'
import { measureFormat, measureName, valueOf } from '../data/sales.js'
import { useDataset } from '../stores/datasetStore.js'
import { useHome } from '../stores/homeStore.js'

/** The chosen measure for each month of the year, or for each year. Picking one filters the page. */
export function useTimeSeries(data) {
  const { filters, measure, isComparing, toggle, setYear } = useHome()
  const { currency, words, years } = useDataset()
  const { year, month } = filters

  const values = data.series.map((row) => valueOf(row, measure))
  const names = year ? MONTHS : years.map(String)
  return {
    name: measureName(measure, words),
    title: `${measureName(measure, words)} ${year ? `by month, ${year}` : 'by year'}`,
    format: measureFormat(measure, currency),
    period: year ? 'month' : 'year',
    names,
    rows: names.map((name, index) => ({ name: year ? shortMonth(name) : name, value: values[index] ?? 0 })),
    best: values.indexOf(Math.max(...values)),
    picked: month ? month - 1 : undefined,
    pick: (index) => (year ? toggle('month', index + 1) : setYear(years[index])),
    previous: data.previous_series && isComparing
      ? { name: year - 1, values: data.previous_series.map((row) => valueOf(row, measure)) }
      : undefined,
  }
}
