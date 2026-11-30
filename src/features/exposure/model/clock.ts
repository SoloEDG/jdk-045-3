export const exposureTickMs = 240

export type ExposurePhase = 'ready' | 'running' | 'paused' | 'complete'

export interface Timer {
  phase: ExposurePhase
  elapsed: number
  target: number
  started: number
}

export function advance(timer: Timer, now: number): Timer {
  const elapsed = Math.min(timer.target, timer.elapsed + (now - timer.started) / exposureTickMs)
  return { ...timer, elapsed, started: now, phase: elapsed >= timer.target ? 'complete' : timer.phase }
}
