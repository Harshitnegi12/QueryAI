import { useLocation } from 'react-router'
import { create } from 'zustand'
import Icon from '../../components/Icon.jsx'
import ModeButton from '../../components/ModeButton.jsx'

/** The page whose help is open. The button and the tips sit in different places, so they share this. */
const useHelp = create((set) => ({
  openPath: null,
  toggle: (path) => set(({ openPath }) => ({ openPath: openPath === path ? null : path })),
}))

export function useIsHelpOpen() {
  const { pathname } = useLocation()
  return useHelp((state) => state.openPath === pathname)
}

/** Help and Night in one rounded box. */
export default function HelpAndMode({ className = '' }) {
  const { pathname } = useLocation()
  const isOpen = useIsHelpOpen()
  const toggle = useHelp((state) => state.toggle)
  return (
    <div className={`sky-pair ${className}`}>
      <button type="button" aria-expanded={isOpen} onClick={() => toggle(pathname)}><Icon name="help" />{isOpen ? 'Close' : 'Help'}</button>
      <ModeButton className="" />
    </div>
  )
}
