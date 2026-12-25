import { useToast } from '../stores/toastStore.js'

export default function Toast() {
  const { text, undo, hide } = useToast()
  const undoIt = () => {
    undo()
    hide()
  }
  return (
    <div role="status" className="pointer-events-none fixed inset-x-0 bottom-6 z-50 flex justify-center px-4">
      {text && (
        <p className="pointer-events-auto flex animate-page items-center gap-3 rounded-lg bg-ink px-[18px] py-3 font-medium text-ground shadow-lg">
          {text}
          {undo && <button type="button" className="min-h-6 font-semibold underline" onClick={undoIt}>Undo</button>}
        </p>
      )}
    </div>
  )
}
