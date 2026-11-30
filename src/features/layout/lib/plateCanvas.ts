import type { Plate } from '../../../shared/document'
import { materialFor, materialMask } from '../../materials'
import { objectToPaper } from './coordinates'

export function drawPlate(ctx: CanvasRenderingContext2D, plate: Plate, selected: string | null) {
  const { width, height } = ctx.canvas
  ctx.fillStyle = '#123953'
  ctx.fillRect(0, 0, width, height)
  for (let i = 0; i < 14000; i++) {
    const x = (i * 5119 + i * i * 3) % width
    const y = (i * 6211 + i * i) % height
    ctx.fillStyle = i % 3 === 0 ? '#e3e4d026' : '#061d3626'
    ctx.fillRect(x, y, 1, 1)
  }
  for (const item of plate.objects) {
    const [w, h] = materialFor(item.material).size
    ctx.save()
    objectToPaper(ctx, item, width, height)
    ctx.globalAlpha = 1 - item.transmission * 0.78
    ctx.drawImage(materialMask(item.material), -w / 2, -h / 2, w, h)
    ctx.restore()
  }
  const active = plate.objects.find(item => item.id === selected)
  if (active) {
    const [w, h] = materialFor(active.material).size
    ctx.save()
    objectToPaper(ctx, active, width, height)
    ctx.strokeStyle = '#ffbf7e'
    ctx.setLineDash([4, 4])
    ctx.strokeRect(-w / 2, -h / 2, w, h)
    ctx.restore()
  }
}
