import { useNavigate } from 'react-router'
import { useLogout } from '../api/auth.js'
import Icon from './Icon.jsx'

export default function LogoutButton() {
  const navigate = useNavigate()
  const logout = useLogout()
  return (
    <button
      type="button"
      className="nav-item"
      disabled={logout.isPending}
      onClick={() => logout.mutate(undefined, { onSuccess: () => navigate('/') })}
    >
      <Icon name="logout" />
      {logout.isError ? 'Try log out again' : 'Log out'}
    </button>
  )
}
