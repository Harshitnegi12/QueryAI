import { flushSync } from 'react-dom'
import { useTheme } from '../stores/themeStore.js'
import Icon from './Icon.jsx'

/** Switches between day and night. The new colours open as a circle from the button. */
export default function ModeButton() {
  const { mode, toggleMode } = useTheme()
  const isNight = mode === 'night'

  const change = async ({ currentTarget }) => {
    const wantsLessMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches
    if (!document.startViewTransition || wantsLessMotion) {
      toggleMode()
      return
    }
    const { left, top, width, height } = currentTarget.getBoundingClientRect()
    const x = left + width / 2
    const y = top + height / 2
    const radius = Math.hypot(Math.max(x, innerWidth - x), Math.max(y, innerHeight - y))
    try {
      await document.startViewTransition(() => flushSync(toggleMode)).ready
      document.documentElement.animate(
        { clipPath: [`circle(0 at ${x}px ${y}px)`, `circle(${radius}px at ${x}px ${y}px)`] },
        { duration: 500, easing: 'ease-in-out', pseudoElement: '::view-transition-new(root)' },
      )
    } catch {
      // The browser skipped the animation. The colours have changed anyway.
    }
  }

  return (
    <button type="button" className="btn btn-quiet" onClick={change}>
      <Icon name={isNight ? 'sun' : 'moon'} />
      {isNight ? 'Day' : 'Night'}
    </button>
  )
}
