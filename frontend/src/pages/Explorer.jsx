import { useState } from 'react'
import { useSearchParams } from 'react-router'
import { useRows, useTable, useTables } from '../api/data.js'
import DataTable from '../components/DataTable.jsx'
import ErrorCard from '../components/ErrorCard.jsx'
import NothingFound from '../components/NothingFound.jsx'
import Segments from '../components/Segments.jsx'
import Skeleton from '../components/Skeleton.jsx'
import { formatCount } from '../data/format.js'
import { TABLES } from '../data/tables.js'
import { useDataset } from '../stores/datasetStore.js'

export default function Explorer() {
  const { data: tables, error, isPending, refetch } = useTables()
  const { firstTable } = useDataset()
  const [params, setParams] = useSearchParams()
  const setSelected = (table) => setParams({ table }, { replace: true })

  if (isPending) return <Skeleton className="h-[480px]" />
  if (error) return <ErrorCard error={error} onRetry={refetch} />

  const asked = params.get('table')
  const selected = tables.some((table) => table.name === asked) ? asked : firstTable

  // Every link between two different tables, as [from, to].
  const links = tables.flatMap((table) =>
    table.foreign_keys
      .filter((key) => key.references_table !== table.name)
      .map((key) => [table.name, key.references_table]),
  )
  const neighbours = [
    ...new Set(links.filter((link) => link.includes(selected)).map(([from, to]) => (from === selected ? to : from))),
  ]

  return (
    <>
      <TableMap tables={tables} links={links} selected={selected} neighbours={neighbours} onSelect={setSelected} />
      <TableDetails key={selected} name={selected} neighbours={neighbours} />
    </>
  )
}

function TableMap({ tables, links, selected, neighbours, onSelect }) {
  const centre = (name) => {
    const [left, top] = TABLES[name].position
    return `${left + 75} ${top + 33}`
  }
  const boxColour = (name) => {
    if (name === selected) return 'border-accent bg-accent text-on-accent'
    if (neighbours.includes(name)) return 'role-1 border-accent bg-tint'
    return 'border-line bg-card hover:border-accent'
  }

  return (
    <section className="card p-3" aria-label="Table map">
      <p className="px-1 pb-2 text-[13px] text-quiet xl:hidden">Swipe sideways to see every table.</p>
      <div className="overflow-x-auto">
        <div className="relative h-[470px] min-w-[860px]">
          <svg viewBox="0 0 1000 470" preserveAspectRatio="none" className="absolute inset-0 size-full" aria-hidden="true">
            {links.map(([from, to]) => {
              const isActive = from === selected || to === selected
              return (
                <path
                  key={`${from}-${to}`}
                  d={`M${centre(from)}L${centre(to)}`}
                  stroke={isActive ? 'var(--a1)' : 'var(--line)'}
                  strokeWidth={isActive ? 2.5 : 2}
                  vectorEffect="non-scaling-stroke"
                />
              )
            })}
          </svg>
          {tables.map(({ name, row_count: rowCount }) => (
            <button
              key={name}
              type="button"
              aria-pressed={name === selected}
              onClick={() => onSelect(name)}
              className={`absolute h-[66px] w-[15%] rounded-lg border px-3.5 text-left transition-colors ${boxColour(name)}`}
              style={{ left: `${TABLES[name].position[0] / 10}%`, top: TABLES[name].position[1] }}
            >
              <span className="block font-semibold">{name}</span>
              <span className="text-[13px]">{formatCount(rowCount)} rows</span>
            </button>
          ))}
        </div>
      </div>
    </section>
  )
}

const VIEWS = [
  { value: 'columns', name: 'Columns' },
  { value: 'rows', name: 'Rows' },
]

function TableDetails({ name, neighbours }) {
  const [view, setView] = useState('columns')
  const { data: table, error, isPending, refetch } = useTable(name)

  if (isPending) return <Skeleton className="h-60" />
  if (error) return <ErrorCard error={error} onRetry={refetch} />

  return (
    <section className="card">
      <div className="mb-4 flex flex-wrap items-center justify-between gap-3">
        <div>
          <h2 className="text-xl">{name}</h2>
          <p className="mt-1 text-base">{TABLES[name].about}</p>
          <p className="text-quiet">Connects to {neighbours.join(', ')}</p>
        </div>
        <Segments label="Show" options={VIEWS} value={view} onChange={setView} />
      </div>
      {view === 'columns' ? <Columns table={table} /> : <Rows name={name} />}
    </section>
  )
}

function Columns({ table }) {
  const linkOf = (column) => table.foreign_keys.find((key) => key.column === column)?.references_table
  return (
    <div className="overflow-x-auto">
      <table className="table">
        <thead>
          <tr>
            {['Column', 'Type', 'Key', 'Different values', 'Empty', 'Lowest', 'Highest'].map((title) => (
              <th key={title} scope="col">{title}</th>
            ))}
          </tr>
        </thead>
        <tbody>
          {table.columns.map((column, index) => {
            const stats = table.stats[index]
            const link = linkOf(column.name)
            return (
              <tr key={column.name}>
                <td className="font-medium">{column.name}</td>
                <td className="text-quiet">{column.type.toLowerCase()}</td>
                <td>
                  {link && <span className="tag role-2">Links to {link}</span>}
                  {!link && column.primary_key && <span className="tag role-4">Key</span>}
                </td>
                <td className="tabular-nums">{formatCount(stats.distinct_values)}</td>
                <td className="tabular-nums">{formatCount(stats.empty_values)}</td>
                <td className="max-w-40 truncate">{stats.minimum ?? '-'}</td>
                <td className="max-w-40 truncate">{stats.maximum ?? '-'}</td>
              </tr>
            )
          })}
        </tbody>
      </table>
    </div>
  )
}

/** Rows of the table. The search looks in every column and every row, not only the ones shown. */
function Rows({ name }) {
  const [search, setSearch] = useState('')
  const { data, error, isPending, refetch } = useRows(name, search.trim())
  if (error) return <ErrorCard error={error} onRetry={refetch} />

  return (
    <>
      <input
        type="search"
        aria-label={`Search ${name}`}
        className="field mb-3 max-w-md"
        placeholder={`Search every row of ${name}`}
        maxLength={100}
        value={search}
        onChange={(event) => setSearch(event.target.value)}
      />
      {isPending && <Skeleton className="h-60" />}
      {data?.rows.length === 0 && <NothingFound onClear={() => setSearch('')}>No row holds "{search}".</NothingFound>}
      {data?.rows.length > 0 && <DataTable {...data} formats={data.columns.map(() => 'text')} />}
    </>
  )
}
