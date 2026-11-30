import { useEffect, useRef } from 'react'
import type { PointerEvent } from 'react'
import type { Plate, PlacedObject } from '../../../shared/document'
import { clamp, paperSize } from '../../../shared/paper'
import { materialFor } from '../../materials'
import { insideObject } from '../lib/coordinates'
import { drawPlate } from '../lib/plateCanvas'

interface Props {
  plate: Plate
  selected: string | null
  locked: boolean
  select: (id: string | null) => void
  edit: (id: string, patch: Partial<PlacedObject>) => void
}

export function PaperCanvas({ plate, selected, locked, select, edit }: Props) {
  const ref = useRef<HTMLCanvasElement>(null)
  const drag = useRef<{ pointer: number; id: string; x: number; y: number } | null>(null)
  const { width, height } = paperSize(plate.format)
  useEffect(() => drawPlate(ref.current!.getContext('2d')!, plate, selected), [plate, selected])

  function point(event: PointerEvent<HTMLCanvasElement>) {
    const bounds = event.currentTarget.getBoundingClientRect()
    return { x: (event.clientX - bounds.left) / bounds.width, y: (event.clientY - bounds.top) / bounds.height }
  }

  function pick(event: PointerEvent<HTMLCanvasElement>) {
    if (locked || event.button !== 0) return
    const { x, y } = point(event)
    const item = [...plate.objects].reverse().find(candidate => {
      const [w, h] = materialFor(candidate.material).size
      return insideObject(candidate, x * width, y * height, width, height, w, h)
    })
    select(item?.id ?? null)
    if (item) {
      drag.current = { pointer: event.pointerId, id: item.id, x: item.x - x, y: item.y - y }
      event.currentTarget.setPointerCapture(event.pointerId)
    }
  }

  return <canvas
    aria-label="感光纸布局"
    className="plate-canvas paper-art"
    ref={ref} width={width} height={height}
    onPointerDown={pick}
    onPointerMove={event => {
      const active = drag.current
      if (locked || active?.pointer !== event.pointerId) return
      const { x, y } = point(event)
      edit(active.id, { x: clamp(x + active.x), y: clamp(y + active.y) })
    }}
    onLostPointerCapture={() => { drag.current = null }}
  />
}
