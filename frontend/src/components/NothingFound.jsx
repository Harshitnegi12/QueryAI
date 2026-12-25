/** Shown when filters leave nothing, with a way back. */
export default function NothingFound({ children, onClear }) {
  return (
    <div className="card flex flex-col items-center gap-3 py-9 text-center">
      <p className="text-quiet">{children}</p>
      <button type="button" className="btn btn-quiet" onClick={onClear}>Clear filters</button>
    </div>
  )
}
