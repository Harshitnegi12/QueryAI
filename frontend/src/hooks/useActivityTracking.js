import { useEffect, useRef } from 'react'
import { useLocation } from 'react-router'
import { api } from '../api/client.js'

const HEARTBEAT_MS = 60_000
const ACTIONS = ['pointerdown', 'pointermove', 'keydown', 'scroll']

/** A missed record must never disturb the employee's work. */
const sendQuietly = (path, body) => api.post(path, body).catch(() => {})

/** Records opened pages, and active time while the employee is using the app. */
export function useActivityTracking() {
  const { pathname } = useLocation()
  const lastPage = useRef(null)

  useEffect(() => {
    if (lastPage.current === pathname) return
    lastPage.current = pathname
    sendQuietly('/activity/page', { page: pathname })
  }, [pathname])

  useEffect(() => {
    let wasActive = false
    const markActive = () => {
      wasActive = true
    }
    const timer = setInterval(() => {
      if (wasActive) sendQuietly('/activity/heartbeat')
      wasActive = false
    }, HEARTBEAT_MS)

    ACTIONS.forEach((action) => window.addEventListener(action, markActive, { passive: true }))
    return () => {
      clearInterval(timer)
      ACTIONS.forEach((action) => window.removeEventListener(action, markActive))
    }
  }, [])
}
