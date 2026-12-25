import { DATASETS } from '../data/datasets.js'
import { useChat } from '../stores/chatStore.js'
import { useDataset, useDatasetStore } from '../stores/datasetStore.js'
import { useHome } from '../stores/homeStore.js'

/** The name of the store. With more than one database, it also lets the employee choose. */
export default function DatasetPicker() {
  const { key, name, about } = useDataset()
  if (Object.keys(DATASETS).length === 1) {
    return (
      <p className="my-1.5 px-3 py-1.5 leading-snug font-semibold">
        {name} <span className="block text-[12.5px] font-normal text-quiet">{about}</span>
      </p>
    )
  }
  const choose = (value) => {
    useDatasetStore.getState().choose(value)
    useHome.getState().reset()
    useChat.getState().clear()
  }
  return (
    <div role="group" aria-label="Database" className="my-1.5 grid grid-cols-2 gap-[3px] rounded-[9px] bg-raised p-[3px]">
      {Object.entries(DATASETS).map(([value, { shortName }]) => (
        <button
          key={value}
          type="button"
          aria-pressed={value === key}
          className={`min-h-10 rounded-[7px] font-medium transition-colors ${value === key ? 'bg-card font-semibold text-ink shadow-sm' : 'text-quiet hover:text-ink'}`}
          onClick={() => choose(value)}
        >
          {shortName}
        </button>
      ))}
      <p className="col-span-2 px-1.5 pb-0.5 text-[12.5px] leading-snug text-quiet">{about}</p>
    </div>
  )
}
