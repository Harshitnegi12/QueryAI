import { useNavigate } from 'react-router'
import { useLogout } from '../api/auth.js'
import Icon from './Icon.jsx'

/** `iconOnly` hides the words but still says them to a screen reader. */
export default function LogoutButton({ className = 'nav-item', iconOnly = false }) {
  const navigate = useNavigate()
  const logout = useLogout()
  const name = logout.isError ? 'Try log out again' : 'Log out'
  return (
    <button
      type="button"
      className={className}
      title={iconOnly ? name : undefined}
      disabled={logout.isPending}
      onClick={() => logout.mutate(undefined, { onSuccess: () => navigate('/') })}
    >
      <Icon name="logout" />
      <span className={iconOnly ? 'sr-only' : ''}>{name}</span>
    </button>
  )
}
