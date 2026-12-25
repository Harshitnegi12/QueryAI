import { useNavigate } from 'react-router'
import { useTour } from '../stores/tourStore.js'

/** The tour shows the parts of Home, so it opens that page first. */
export function useStartTour() {
  const navigate = useNavigate()
  const start = useTour((state) => state.start)
  return () => {
    navigate('/dashboard')
    start()
  }
}
