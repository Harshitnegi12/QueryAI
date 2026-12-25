import { flushSync } from 'react-dom'
import { useTheme } from '../stores/themeStore.js'
import Icon from './Icon.jsx'

/** Switches between day and night with a short fade. `iconOnly` hides the word on the screen. */
export default function ModeButton({ className = 'btn btn-quiet', iconOnly = false }) {
  const { mode, toggleMode } = useTheme()
  const isNight = mode === 'night'
  const name = isNight ? 'Day' : 'Night'
  const change = () => {
    if (document.startViewTransition) document.startViewTransition(() => flushSync(toggleMode))
    else toggleMode()
  }
  return (
    <button type="button" className={className} title={iconOnly ? name : undefined} onClick={change}>
      <Icon name={isNight ? 'sun' : 'moon'} />
      <span className={iconOnly ? 'sr-only' : ''}>{name}</span>
    </button>
  )
}
