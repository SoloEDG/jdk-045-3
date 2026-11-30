import { useEffect, useState } from 'react'
import { clamp } from '../../../shared/paper'

const rinseMs = 3200

export function useRinse() {
  const [startTime, setStartTime] = useState<number | null>(null)
  const [progress, setProgress] = useState(0)
  const running = startTime !== null && progress < 1
  useEffect(() => {
    if (!running || startTime === null) return
    const interval = window.setInterval(() => setProgress(clamp((performance.now() - startTime) / rinseMs)), 64)
    return () => window.clearInterval(interval)
  }, [running, startTime])
  return {
    running, progress,
    start: () => {
      if (startTime === null) setStartTime(performance.now())
    },
    reset: () => {
      setStartTime(null)
      setProgress(0)
    },
  }
}
