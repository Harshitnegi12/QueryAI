import { useHome } from '../../stores/homeStore.js'

/** Shows or hides the year before. The first year and "All" have nothing to compare with. */
export default function CompareButton({ data }) {
  const { filters, isComparing, toggleComparing } = useHome()
  if (!data.previous_series) return null
  return (
    <button type="button" className="chip" aria-pressed={isComparing} onClick={toggleComparing}>
      Compare with {filters.year - 1}
    </button>
  )
}
