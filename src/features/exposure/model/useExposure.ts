import { useEffect, useState } from 'react'
import { advance } from './clock'
import type { Timer } from './clock'

const initial: Timer = { phase: 'ready', elapsed: 0, target: 0, started: 0 }

export function useExposure() {
  const [timer, setTimer] = useState(initial)
  useEffect(() => {
    if (timer.phase !== 'running') return
    const interval = window.setInterval(() => setTimer(current => current.phase === 'running' ? advance(current, performance.now()) : current), 40)
    return () => window.clearInterval(interval)
  }, [timer.phase])
  return {
    timer,
    start: (seconds: number) => setTimer({ phase: 'running', elapsed: 0, target: seconds, started: performance.now() }),
    pause: () => setTimer(current => {
      if (current.phase !== 'running') return current
      const updated = advance(current, performance.now())
      return updated.phase === 'complete' ? updated : { ...updated, phase: 'paused' }
    }),
    resume: () => setTimer(current => current.phase === 'paused' ? { ...current, phase: 'running', started: performance.now() } : current),
    reset: () => setTimer(initial),
  }
}
