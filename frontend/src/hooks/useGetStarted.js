import { useState } from 'react'
import { useProgress } from '../api/dashboard.js'

const HIDE_KEY = 'queryai-hide-get-started'

/** Three first steps, or null once they are done or the employee hid them. */
export function useGetStarted() {
  const [isHidden, setIsHidden] = useState(() => localStorage.getItem(HIDE_KEY) === 'yes')
  const { data: progress } = useProgress()
  if (isHidden || !progress) return null

  const steps = [
    { name: 'Ask your first question', path: '/chat', icon: 'chat', done: progress.asked_question },
    { name: 'Make a chart', path: '/studio', icon: 'chart', done: progress.opened_chart },
    { name: 'Share a report', path: '/reports', icon: 'report', done: progress.exported_report },
  ]
  const doneCount = steps.filter((step) => step.done).length
  if (doneCount === steps.length) return null

  const hide = () => {
    localStorage.setItem(HIDE_KEY, 'yes')
    setIsHidden(true)
  }
  return { steps, doneCount, hide }
}
