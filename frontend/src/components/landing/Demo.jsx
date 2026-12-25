import { useState } from 'react'
import { DEMO_STARTS, findDemoAnswer } from '../../data/demo.js'
import EditableQuestion from '../chat/EditableQuestion.jsx'
import Icon from '../Icon.jsx'
import ResultChart from '../ResultChart.jsx'
import Segments from '../Segments.jsx'
import SqlLines from '../SqlLines.jsx'

/** A question visitors can change, with its chart and SQL side by side. The answers are saved in demo.json. */
export default function Demo() {
  const [plan, setPlan] = useState(DEMO_STARTS[0].plan)
  const [pointed, setPointed] = useState(0)
  const { editable, sql, chart, summary } = findDemoAnswer(plan)

  return (
    <>
      <div className="demo-question border-b border-line bg-raised p-[clamp(18px,3vw,28px)]">
        <div className="mb-3 flex flex-wrap items-center justify-between gap-3">
          <h2>Change any underlined word</h2>
          <Segments
            label="Example"
            options={DEMO_STARTS.map((start) => ({ value: start.plan, name: start.name }))}
            value={plan}
            onChange={setPlan}
          />
        </div>
        <EditableQuestion editable={editable} onChange={setPlan} onPoint={setPointed} className="text-[clamp(21px,3vw,30px)] leading-[1.5]" />
      </div>
      <div className="grid grid-cols-1 lg:grid-cols-2">
        <div className="min-h-[330px] min-w-0 p-[clamp(18px,3vw,28px)]">
          <p className="mb-3 text-lg leading-snug font-semibold" aria-live="polite">{summary}</p>
          <ResultChart chart={chart} />
        </div>
        <div className="min-w-0 border-line p-[clamp(18px,3vw,28px)] max-lg:border-t lg:border-l">
          <div className="mb-2.5 flex items-center justify-between">
            <strong className="font-semibold">The SQL it wrote</strong>
            <span className="tag role-1 gap-1"><Icon name="check" size={14} strokeWidth={3} />Checked</span>
          </div>
          <SqlLines lines={sql} activePart={pointed} className="text-[12.5px]" />
        </div>
      </div>
    </>
  )
}
