import { useState } from 'react'
import ProfileDialog from './ProfileDialog.jsx'
import Tour from './Tour.jsx'

/** After login: first the missing profile details, then the tour of the app. */
export default function Welcome({ user }) {
  const [isLater, setIsLater] = useState(false)
  if (user.role === 'employee' && !user.department && !isLater) {
    return <ProfileDialog user={user} title="Please complete your profile" closeText="Later" onClose={() => setIsLater(true)} />
  }
  return <Tour user={user} />
}
