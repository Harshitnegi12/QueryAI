import { formatColumn, formatValue } from '../data/format.js'

/** A query result as a table. Numbers are on the right, as in a spreadsheet. */
export default function DataTable({ columns, rows, formats, truncated }) {
  const align = (index) => (formats[index] === 'text' ? '' : 'text-right tabular-nums')
  return (
    <>
      <div className="max-h-[440px] overflow-auto">
        <table className="table">
          <thead className="sticky top-0 bg-card">
            <tr>
              {columns.map((name, index) => (
                <th key={index} scope="col" className={align(index)}>{formatColumn(name)}</th>
              ))}
            </tr>
          </thead>
          <tbody>
            {rows.map((row, rowIndex) => (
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
