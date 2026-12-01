import { useEffect, useRef } from 'react'
import type { CoatConflict, CoatPlan } from '../lib/types'
import type { PaperShape } from '../lib/shapes'
import { drawPlan } from '../lib/planCanvas'

interface Props {
  shape: PaperShape
  plan: CoatPlan
  replayUntil: number
  selected: number | null
  highlight: CoatConflict['kind'] | null
  onSelectStroke: (id: number | null) => void
}

export function CoatingCanvas({ shape, plan, replayUntil, selected, highlight, onSelectStroke }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)

  useEffect(() => {
    const canvas = ref.current
    if (canvas) drawPlan(canvas.getContext('2d')!, shape, plan, { replayUntil, selected, highlight })
  }, [shape, plan, replayUntil, selected, highlight])

  return <canvas
    ref={ref}
    width={plan.width}
    height={plan.height}
    className="paper-art plate-canvas"
    aria-label="手工涂布刷痕计划"
    onPointerDown={event => {
      const bounds = event.currentTarget.getBoundingClientRect()
      const x = (event.clientX - bounds.left) / bounds.width
      const y = (event.clientY - bounds.top) / bounds.height
      const brush = plan.params.brushMm / plan.mmPerPx / Math.max(plan.width, 1)
      const hit = [...plan.strokes].reverse().find(stroke => {
        const along = stroke.horizontal
          ? Math.abs(y - stroke.from.y)
          : Math.abs(x - stroke.from.x)
        const lo = Math.min(stroke.from.x, stroke.to.x)
        const hi = Math.max(stroke.from.x, stroke.to.x)
        const loY = Math.min(stroke.from.y, stroke.to.y)
        const hiY = Math.max(stroke.from.y, stroke.to.y)
        const inLine = stroke.horizontal
          ? x >= lo && x <= hi && along < brush
          : y >= loY && y <= hiY && along < brush
        return inLine
      })
      onSelectStroke(hit?.id ?? null)
    }}
  />
}
