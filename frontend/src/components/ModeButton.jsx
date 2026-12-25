import { flushSync } from 'react-dom'
import { useTheme } from '../stores/themeStore.js'
import Icon from './Icon.jsx'

/** Switches between day and night with a short fade, where the browser supports it. */
export default function ModeButton({ className = 'btn btn-quiet' }) {
  const { mode, toggleMode } = useTheme()
  const isNight = mode === 'night'
  const change = () => {
    if (document.startViewTransition) document.startViewTransition(() => flushSync(toggleMode))
    else toggleMode()
  }

  return (
    <button type="button" className={className} onClick={change}>
      <Icon name={isNight ? 'sun' : 'moon'} />
      {isNight ? 'Day' : 'Night'}
    </button>
  )
}
