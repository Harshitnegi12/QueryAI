import { useTheme } from '../stores/themeStore.js'
import Icon from './Icon.jsx'

/** Switches between day and night. */
export default function ModeButton() {
  const { mode, toggleMode } = useTheme()
  const isNight = mode === 'night'
  return (
    <button type="button" className="btn btn-quiet" onClick={toggleMode}>
      <Icon name={isNight ? 'sun' : 'moon'} />
      {isNight ? 'Day' : 'Night'}
    </button>
  )
}
