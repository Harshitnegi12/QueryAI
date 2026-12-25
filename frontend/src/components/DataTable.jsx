import { useState } from 'react'
import { formatColumn, formatValue } from '../data/format.js'

/** Numbers by size, everything else by the alphabet. Empty cells go last. */
function compare(first, second) {
  if (first === null || second === null) return (first === null) - (second === null)
  if (typeof first === 'number' && typeof second === 'number') return first - second
  return String(first).localeCompare(String(second), undefined, { numeric: true })
}

/** A query result as a table. Clicking a column sorts by it, and a third click undoes that. */
export default function DataTable({ columns, rows, formats, truncated }) {
  const [sort, setSort] = useState(null)
  const align = (index) => (formats[index] === 'text' ? '' : 'text-right tabular-nums')
  const sorted = sort ? rows.toSorted((a, b) => compare(a[sort.column], b[sort.column]) * sort.direction) : rows
  const sortBy = (column) => {
    if (sort?.column !== column) setSort({ column, direction: 1 })
    else setSort(sort.direction === 1 ? { column, direction: -1 } : null)
  }

  return (
    <>
      <div className="max-h-[440px] overflow-auto">
        <table className="table">
          <thead className="sticky top-0 bg-card">
            <tr>
              {columns.map((name, index) => {
                const direction = sort?.column === index ? sort.direction : 0
                return (
                  <th key={index} scope="col" className={align(index)} aria-sort={direction ? (direction === 1 ? 'ascending' : 'descending') : undefined}>
                    <button type="button" className="min-h-9 font-semibold hover:text-ink" onClick={() => sortBy(index)}>
                      {formatColumn(name)} <span aria-hidden="true">{direction ? (direction === 1 ? '↑' : '↓') : ''}</span>
                    </button>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {sorted.map((row, rowIndex) => (
              <tr key={rowIndex}>
                {row.map((value, index) => (
                  <td key={index} className={align(index)}>{formatValue(value, formats[index])}</td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      {truncated && <p className="mt-2 text-[13px] text-quiet">Only the first {rows.length} rows are shown.</p>}
    </>
  )
}
