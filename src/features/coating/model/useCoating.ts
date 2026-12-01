import { useEffect, useMemo, useRef, useState } from 'react'
import type { Plate } from '../../../shared/document'
import { paperSize } from '../../../shared/paper'
import { planCoating } from '../lib/planner'
import { shapeFor, type PaperShape } from '../lib/shapes'
import { thinZones } from '../lib/thinZone'
import { defaultSpec, type CoatPlan, type CoatSpec } from '../lib/types'

export function useCoating(plate: Plate) {
  const [shapeId, setShapeId] = useState('rect-p')
  const [spec, setSpec] = useState<CoatSpec>(defaultSpec)
  const [confirmed, setConfirmed] = useState(false)
  const [step, setStep] = useState(0)
  const [playing, setPlaying] = useState(false)
  const playRef = useRef<number | null>(null)

  const shape: PaperShape = shapeFor(shapeId)
  const { width, height } = paperSize(plate.format)

  const plan: CoatPlan = useMemo(() => {
    const thin = thinZones(plate, shape, width, height)
    return planCoating({ shape, spec, width, height, thin })
  }, [plate, shape, spec, width, height])

  // 排版或纸形变化后，计划回到草案，避免拿旧布局去曝光
  useEffect(() => {
    setConfirmed(false)
    setPlaying(false)
    setStep(0)
  }, [plate, shapeId])

  useEffect(() => () => {
    if (playRef.current !== null) window.clearInterval(playRef.current)
  }, [])

  const replayUntil = plan.strokes.length && step > 0 ? plan.strokes[Math.min(step, plan.strokes.length) - 1].startAt + 0.01 : 0
  const totalSteps = plan.strokes.length

  function togglePlay() {
    if (playing) {
      setPlaying(false)
      return
    }
    if (step >= totalSteps) setStep(0)
    setPlaying(true)
  }

  useEffect(() => {
    if (!playing) {
      if (playRef.current !== null) {
        window.clearInterval(playRef.current)
        playRef.current = null
      }
      return
    }
    playRef.current = window.setInterval(() => {
      setStep(current => {
        if (current >= totalSteps) {
          setPlaying(false)
          return current
        }
        return current + 1
      })
    }, 650)
    return () => {
      if (playRef.current !== null) window.clearInterval(playRef.current)
    }
  }, [playing, totalSteps])

  return {
    shape, shapeId, setShapeId,
    spec,
    updateSpec: (patch: Partial<CoatSpec>) => {
      setSpec(current => ({ ...current, ...patch }))
      setConfirmed(false)
    },
    plan, confirmed,
    confirm: () => {
      if (!plan.feasible) return false
      setConfirmed(true)
      setStep(totalSteps)
      setPlaying(false)
      return true
    },
    reopen: () => setConfirmed(false),
    step, setStep: (next: number) => {
      setPlaying(false)
      setStep(Math.max(0, Math.min(totalSteps, next)))
    },
    togglePlay, playing, replayUntil, totalSteps,
  }
}
