import { DATASETS } from '../data/datasets.js'
import { useDataset, useDatasetStore } from '../stores/datasetStore.js'

/** Chooses the database that every page and question uses. */
export default function DatasetPicker() {
  const { key, about } = useDataset()
  const choose = useDatasetStore((state) => state.choose)
  return (
    <label className="mx-1 mt-1 block" title={about}>
      <span className="px-2 text-[13px] text-quiet">Database</span>
      <select className="field mt-1 min-h-10 py-1.5" value={key} onChange={(event) => choose(event.target.value)}>
        {Object.entries(DATASETS).map(([value, { name }]) => <option key={value} value={value}>{name}</option>)}
      </select>
    </label>
  )
}
