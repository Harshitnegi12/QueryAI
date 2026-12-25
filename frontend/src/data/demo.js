import DEMO from './demo.json'

const LIMIT = 4

/** The questions a visitor can start from. */
export const DEMO_STARTS = [
  { name: 'Top artists', plan: { group: 'product', measure: 'revenue', year: 2025, limit: 5 } },
  { name: 'Countries', plan: { group: 'place', measure: 'revenue', year: 2024, limit: 5 } },
  { name: 'Monthly sales', plan: { group: 'month', measure: 'revenue', year: 2025, limit: 5 } },
  { name: 'Genres', plan: { group: 'category', measure: 'units', year: null, limit: 5 } },
]

/** The saved answer for a plan. Lists are saved with ten rows and cut to the chosen "Top 5" here. */
export function findDemoAnswer(plan) {
  const { words, sql, chart, summary } = DEMO.answers[`${plan.group} ${plan.measure} ${plan.year ?? 'all'}`]
  const withLimit = (role, text) => (role === LIMIT ? text.replace(/\d+$/, plan.limit) : text)
  const changes = Object.entries(DEMO.changes).map(([key, options]) => [
    key,
    options.map((option) => ({ ...option, selected: option.change[key] === plan[key] })),
  ])
  return {
    editable: {
      plan,
      words: words.map((word) => ({ ...word, text: withLimit(word.role, word.text) })),
      changes: Object.fromEntries(changes),
    },
    sql: sql.map(([role, text]) => [role, withLimit(role, text)]),
    chart: chart.type === 'bar' ? { ...chart, rows: chart.rows.slice(0, plan.limit) } : chart,
    summary,
  }
}
