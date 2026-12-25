import { useRef, useState } from 'react'
import { useSearchParams } from 'react-router'
import { useSales } from '../api/data.js'
import { useAnswer } from '../api/history.js'
import ErrorCard from '../components/ErrorCard.jsx'
import Segments from '../components/Segments.jsx'
import Skeleton from '../components/Skeleton.jsx'
import StudioChart from '../components/StudioChart.jsx'
import { saveChartAsPng } from '../data/download.js'
import { formatColumn } from '../data/format.js'
import { useDataset } from '../stores/datasetStore.js'
import { useTheme } from '../stores/themeStore.js'
import { useToast } from '../stores/toastStore.js'

const TYPES = [
  { value: 'bar', name: 'Bar' },
  { value: 'line', name: 'Line' },
  { value: 'pie', name: 'Pie' },
]
const COLOURS = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)']
const COLOUR_NAMES = {
  green: ['Green', 'Blue', 'Amber', 'Violet'],
  purple: ['Purple', 'Blue', 'Amber', 'Green'],
}
const MAX_POINTS = 12

/** Draws the sales data, or the answer named in the address (?answer=12). */
export default function Studio() {
  const [params, setParams] = useSearchParams()
  const answerId = params.get('answer')
  return answerId ? (
    <AnswerStudio id={answerId} onClose={() => setParams({})} />
  ) : (
    <SalesStudio />
  )
}

function SalesStudio() {
  const { chartGroups, readyCharts } = useDataset()
  const [ready, setReady] = useState(null)
  const [group, setGroup] = useState(chartGroups[0])
  const query = useSales(group)
  const openReady = (chart) => {
    setReady(chart)
    setGroup(chart.group)
  }
  const openGroup = (value) => {
    setReady(null)
    setGroup(value)
  }
  return (
    <Editor
      key={`${group} ${ready?.name}`}
      query={query}
      start={ready ? { type: ready.type, title: ready.name } : {}}
      source={
        <>
          <Setting name="Ready-made charts">
            <div className="flex flex-wrap gap-2">
              {readyCharts.map((chart) => (
                <button key={chart.name} type="button" className="chip" aria-pressed={chart === ready} onClick={() => openReady(chart)}>{chart.name}</button>
              ))}
            </div>
          </Setting>
          <Setting name="Compare">
            <Segments label="Compare" options={chartGroups.map((value) => ({ value, name: formatColumn(value) }))} value={group} onChange={openGroup} />
          </Setting>
        </>
      }
    />
  )
}

function AnswerStudio({ id, onClose }) {
  const query = useAnswer(id)
  return (
    <Editor
      query={query}
      source={
        <Setting name="Your answer">
          <p className="font-medium">{query.data?.question}</p>
          <button type="button" className="btn-link" onClick={onClose}>Use sales data instead</button>
        </Setting>
      }
    />
  )
}

function Setting({ name, children }) {
  return (
    <div>
      <h3 className="label tracking-normal">{name}</h3>
      {children}
    </div>
  )
}

/** `start` holds the first choices: type and title. */
function Editor({ query, source, start = {} }) {
  const { data, error, isPending, refetch } = query
  const chartBox = useRef(null)
  const [choice, setChoice] = useState(start)
  const [color, setColor] = useState(COLOURS[0])
  const palette = useTheme((state) => state.palette)
  const say = useToast((state) => state.say)
  const update = (changes) => setChoice({ ...choice, ...changes })

  if (isPending) return <Skeleton className="h-[480px]" />
  if (error) return <ErrorCard error={error} onRetry={refetch} />

  const columns = data.columns.map((name, value) => ({ value, name: formatColumn(name) }))
  const measures = columns.filter(({ value }) => data.formats[value] !== 'text')
  const labels = columns.filter(({ value }) => data.formats[value] === 'text')
  if (!measures.length || !labels.length || data.rows.length < 2) {
    return (
      <section className="card flex flex-col items-start gap-4">
        {source}
        <p className="text-quiet">This answer has no numbers to compare, so it cannot become a chart.</p>
      </section>
    )
  }

  const x = choice.x ?? labels[0].value
  const y = choice.y ?? measures[0].value
  const type = choice.type ?? (data.chart?.type === 'line' ? 'line' : 'bar')
  const measure = columns[y].name
  const allRows = data.rows.map((row) => ({ name: String(row[x] ?? 'Unknown'), value: row[y] ?? 0 }))
  const rows = type === 'bar' ? allRows.slice(0, MAX_POINTS) : allRows
  const plainTitle = `${measure} by ${columns[x].name.toLowerCase()}`
  const title = choice.title?.trim() || plainTitle

  const download = async () => {
    await saveChartAsPng(chartBox.current.querySelector('svg'), title, `${title.toLowerCase().replace(/[^\p{L}\p{N}]+/gu, '-')}.png`)
    say('Your chart is in your downloads.')
  }

  return (
    <div className="grid items-start grid-cols-1 gap-[18px] xl:grid-cols-[370px_minmax(0,1fr)]">
      <section className="card flex flex-col gap-[18px]">
        {source}
        {labels.length > 1 && (
          <Setting name="X axis"><Segments label="X axis" options={labels} value={x} onChange={(value) => update({ x: value })} /></Setting>
        )}
        <Setting name="Measure"><Segments label="Measure" options={measures} value={y} onChange={(value) => update({ y: value })} /></Setting>
        <Setting name="Chart type"><Segments label="Chart type" options={TYPES} value={type} onChange={(value) => update({ type: value })} /></Setting>
        {type !== 'pie' && (
          <Setting name="Colour">
            <div className="flex gap-2.5">
              {COLOURS.map((value, index) => (
                <button
                  key={value}
                  type="button"
                  aria-label={COLOUR_NAMES[palette][index]}
                  aria-pressed={value === color}
                  className="size-11 rounded-lg border-4 border-card aria-pressed:outline-2 aria-pressed:outline-ink"
                  style={{ background: value }}
                  onClick={() => setColor(value)}
                />
              ))}
            </div>
          </Setting>
        )}
        <label>
          <span className="label">Chart name</span>
          <input className="field" maxLength={80} placeholder={plainTitle} value={choice.title ?? ''} onChange={(event) => update({ title: event.target.value })} />
        </label>
        <button type="button" className="btn btn-primary" onClick={download}>Download PNG</button>
      </section>
      <section className="card">
        <h2 className="text-xl">{title}</h2>
        <p className="mt-1 mb-4 text-quiet">{describeRows(type, rows.length, allRows.length)}</p>
        <div ref={chartBox}>
          <StudioChart type={type} rows={rows} measure={measure} format={data.formats[y]} color={color} />
        </div>
      </section>
    </div>
  )
}

function describeRows(type, shown, total) {
  if (type === 'pie') return total > 5 ? 'The four largest, and the rest as Others.' : 'Share of the total.'
  return shown < total ? `The first ${shown} of ${total}.` : `All ${total}.`
}
