import type { PlacedObject } from '../../../shared/document'

export function objectToPaper(ctx: CanvasRenderingContext2D, item: PlacedObject, width: number, height: number) {
  ctx.translate(item.x * width, item.y * height)
  ctx.rotate(item.angle * Math.PI / 180)
  ctx.scale(item.scale, item.scale)
}

export function insideObject(item: PlacedObject, x: number, y: number, width: number, height: number, itemWidth: number, itemHeight: number) {
  const dx = x - item.x * width
  const dy = y - item.y * height
  const angle = item.angle * Math.PI / 180
  const localX = dx * Math.cos(angle) + dy * Math.sin(angle)
  const localY = -dx * Math.sin(angle) + dy * Math.cos(angle)
  return Math.abs(localX) <= itemWidth * item.scale / 2 && Math.abs(localY) <= itemHeight * item.scale / 2
}
