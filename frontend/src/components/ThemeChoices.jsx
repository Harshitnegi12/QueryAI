import { useSaveTheme, useUser } from '../api/auth.js'
import { DESIGNS } from '../designs/index.js'
import { useDesign } from '../stores/designStore.js'
import { useToast } from '../stores/toastStore.js'

/** One button for each theme, with its three main colours. */
export default function ThemeChoices({ className = '' }) {
  const { id: chosen, choose } = useDesign()
  const { data: user } = useUser()
  const { mutateAsync: save } = useSaveTheme()
  const pick = async (id) => {
    try {
      await choose(id)
      if (user) await save(id)
    } catch {
      useToast.getState().say('This theme could not be loaded or saved. Please try again.')
    }
  }
  return (
    <div className={className} role="group" aria-label="Theme">
      {DESIGNS.map(({ id, name, about, colours }) => (
        <button key={id} type="button" className="theme-choice" aria-pressed={id === chosen} onClick={() => pick(id)}>
          <span className="flex shrink-0 overflow-hidden rounded-md border border-line" aria-hidden="true">
            {colours.map((colour) => <span key={colour} className="h-8 w-3.5" style={{ background: colour }} />)}
          </span>
          <span>
            <span className="block font-semibold">{name}</span>
            <span className="block text-[13px] text-quiet">{about}</span>
          </span>
        </button>
      ))}
    </div>
  )
}
