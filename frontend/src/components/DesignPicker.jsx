import { DESIGNS } from '../designs/index.js'
import { useDesign } from '../stores/designStore.js'
import { useToast } from '../stores/toastStore.js'

/** While the team compares designs, the choice is on top of every page. */
const SHOW_DESIGN_BAR = true

/** One button for each design. */
export function DesignChoices({ className = '', buttonClass = 'chip' }) {
  const { id: chosen, choose } = useDesign()
  const pick = (id) => choose(id).catch(() => useToast.getState().say('This design did not load. Please try again.'))
  return (
    <div className={`flex flex-wrap ${className}`} role="group" aria-label="Design">
      {DESIGNS.map(({ id, name, about }) => (
        <button key={id} type="button" className={buttonClass} title={about} aria-pressed={id === chosen} onClick={() => pick(id)}>{name}</button>
      ))}
    </div>
  )
}

export default function DesignBar() {
  if (!SHOW_DESIGN_BAR || DESIGNS.length === 1) return null
  return (
    <div className="flex items-center justify-center gap-3 border-b border-line bg-card px-3 text-[13px]">
      <span className="text-quiet max-sm:hidden">Compare designs</span>
      <DesignChoices buttonClass="design-tab" />
    </div>
  )
}
