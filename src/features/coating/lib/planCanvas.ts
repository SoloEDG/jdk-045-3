import type { CoatConflict, CoatPlan, CoatStroke, RefillPoint } from './types'
import type { PaperShape } from './shapes'

const conflictColor: Record<CoatConflict['kind'], string> = {
  miss: '#c2572c',
  drylap: '#b3261e',
  surplus: '#7a4fd0',
}
const conflictGlyph: Record<CoatConflict['kind'], string> = {
  miss: '缺',
  drylap: '干',
  surplus: '余',
}

function trace(ctx: CanvasRenderingContext2D, shape: PaperShape) {
  const { width, height } = ctx.canvas
  ctx.beginPath()
  shape.polygon.forEach((point, index) => {
    const x = point.x * width
    const y = point.y * height
    if (index === 0) ctx.moveTo(x, y)
    else ctx.lineTo(x, y)
  })
  ctx.closePath()
}

export function drawPlan(
  ctx: CanvasRenderingContext2D,
  shape: PaperShape,
  plan: CoatPlan,
  options: { replayUntil: number; selected: number | null; highlight?: CoatConflict['kind'] | null },
) {
  const { width, height } = ctx.canvas
  const { replayUntil, selected, highlight } = options
  const brushPx = plan.params.brushMm / plan.mmPerPx

  ctx.clearRect(0, 0, width, height)
  ctx.fillStyle = '#e6e1d0'
  ctx.fillRect(0, 0, width, height)

  // 纸形与涂层热力
  ctx.save()
  trace(ctx, shape)
  ctx.fillStyle = '#fbf8ee'
  ctx.fill()
  ctx.clip()
  const image = ctx.createImageData(width, height)
  for (let i = 0; i < plan.layers.length; i++) {
    const layers = plan.layers[i]
    if (layers === 0) continue
    const alpha = layers === 1 ? 46 : layers === 2 ? 92 : 148
    image.data[i * 4] = 16
    image.data[i * 4 + 1] = 66
    image.data[i * 4 + 2] = 96
    image.data[i * 4 + 3] = alpha
  }
  ctx.putImageData(image, 0, 0)
  ctx.restore()

  ctx.save()
  trace(ctx, shape)
  ctx.strokeStyle = '#b9b3a1'
  ctx.lineWidth = 1.5
  ctx.stroke()

  const drawDrop = (drop: RefillPoint, label: string) => {
    const x = drop.x * width
    const y = drop.y * height
    ctx.beginPath()
    ctx.arc(x, y, Math.max(3, brushPx * 0.16), 0, Math.PI * 2)
    ctx.fillStyle = '#0f7fa6'
    ctx.fill()
    ctx.lineWidth = 1
    ctx.strokeStyle = '#f4fbff'
    ctx.stroke()
    ctx.fillStyle = '#07415a'
    ctx.font = '9px "IBM Plex Mono", monospace'
    ctx.textAlign = 'left'
    ctx.fillText(label, x + 4, y - 3)
  }

  plan.strokes.forEach(stroke => {
    if (stroke.startAt > replayUntil) return
    drawStroke(ctx, stroke, brushPx, width, height, selected === stroke.id)
    const remaining = Math.min(stroke.lengthMm, Math.max(0, (replayUntil - stroke.startAt) * plan.params.speedMmS))
    const done = stroke.lengthMm === 0 ? 1 : remaining / stroke.lengthMm
    stroke.refills.forEach((drop, index) => {
      if (drop.atMm / stroke.lengthMm <= done) drawDrop(drop, `${stroke.id + 1}-${index + 1}`)
    })
  })

  // 冲突标记
  plan.conflicts.forEach(conflict => {
    if (highlight && conflict.kind !== highlight) return
    const x = conflict.x * width
    const y = conflict.y * height
    const r = 9
    ctx.beginPath()
    ctx.arc(x, y, r, 0, Math.PI * 2)
    ctx.fillStyle = conflictColor[conflict.kind]
    ctx.globalAlpha = 0.92
    ctx.fill()
    ctx.globalAlpha = 1
    ctx.lineWidth = 1.5
    ctx.strokeStyle = '#fff7ef'
    ctx.stroke()
    ctx.fillStyle = '#fff'
    ctx.font = 'bold 10px "PingFang SC", sans-serif'
    ctx.textAlign = 'center'
    ctx.textBaseline = 'middle'
    ctx.fillText(conflictGlyph[conflict.kind], x, y + 0.5)
    if (conflict.thin) {
      ctx.beginPath()
      ctx.arc(x, y, r + 3.5, 0, Math.PI * 2)
      ctx.strokeStyle = '#f0c14b'
      ctx.lineWidth = 1.5
      ctx.stroke()
    }
  })
  ctx.restore()
}

function drawStroke(ctx: CanvasRenderingContext2D, stroke: CoatStroke, brushPx: number, width: number, height: number, active: boolean) {
  const x0 = stroke.from.x * width
  const y0 = stroke.from.y * height
  const x1 = stroke.to.x * width
  const y1 = stroke.to.y * height
  ctx.lineCap = 'round'
  ctx.beginPath()
  ctx.moveTo(x0, y0)
  ctx.lineTo(x1, y1)
  ctx.lineWidth = brushPx
  ctx.strokeStyle = active ? 'rgba(15, 84, 121, 0.82)' : 'rgba(22, 70, 104, 0.42)'
  ctx.stroke()
  ctx.lineWidth = 1.2
  ctx.strokeStyle = 'rgba(10, 38, 58, 0.55)'
  ctx.setLineDash([5, 4])
  ctx.stroke()
  ctx.setLineDash([])

  // 方向箭头
  const mx = (x0 + x1) / 2
  const my = (y0 + y1) / 2
  const angle = Math.atan2(y1 - y0, x1 - x0)
  const size = Math.min(7, brushPx * 0.32)
  ctx.beginPath()
  ctx.moveTo(mx + size * Math.cos(angle), my + size * Math.sin(angle))
  ctx.lineTo(mx - size * Math.cos(angle - 0.6), my - size * Math.sin(angle - 0.6))
  ctx.lineTo(mx - size * Math.cos(angle + 0.6), my - size * Math.sin(angle + 0.6))
  ctx.closePath()
  ctx.fillStyle = '#0c2c40'
  ctx.fill()

  // 编号徽标
  const r = Math.max(7, brushPx * 0.34)
  ctx.beginPath()
  ctx.arc(x0, y0, r, 0, Math.PI * 2)
  ctx.fillStyle = stroke.farEntry ? '#9b4c31' : '#163d56'
  ctx.fill()
  ctx.strokeStyle = '#fbf8ee'
  ctx.lineWidth = 1
  ctx.stroke()
  ctx.fillStyle = '#fbf8ee'
  ctx.font = `bold ${Math.max(9, r)}px "IBM Plex Mono", monospace`
  ctx.textAlign = 'center'
  ctx.textBaseline = 'middle'
  ctx.fillText(String(stroke.id + 1), x0, y0 + 0.5)
}

/** 导出保留计划涂布分布的对比图（无操作标记，只有分布与冲突位置） */
export function planImage(shape: PaperShape, plan: CoatPlan): string {
  const canvas = document.createElement('canvas')
  canvas.width = plan.width
  canvas.height = plan.height
  const ctx = canvas.getContext('2d')!
  drawPlan(ctx, shape, plan, { replayUntil: Number.POSITIVE_INFINITY, selected: null, highlight: null })
  return canvas.toDataURL('image/png')
}
