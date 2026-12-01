import type { Plate } from '../../../shared/document'
import { paperSize } from '../../../shared/paper'
import { materialFor, materialMask } from '../../materials'
import { objectToPaper } from '../../layout'
import { insidePolygon } from './shapes'
import type { PaperShape } from './shapes'

/**
 * 依据曝光图案找出薄涂区：透光高、遮挡弱的位置只需要一层均匀液量，
 * 多叠一层就会把浅灰压成深蓝。返回与纸面同分辨率的 0/1 栅格。
 */
export function thinZones(plate: Plate, shape: PaperShape, width: number, height: number): Uint8Array {
  const backing = paperSize(plate.format)
  const sx = width / backing.width
  const sy = height / backing.height
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  const dose = new Float32Array(width * height).fill(1)

  for (const item of plate.objects) {
    const [w, h] = materialFor(item.material).size
    ctx.clearRect(0, 0, width, height)
    ctx.save()
    objectToPaper(ctx, item, backing.width, backing.height)
    ctx.scale(sx, sy)
    ctx.drawImage(materialMask(item.material), -w / 2, -h / 2, w, h)
    ctx.restore()
    const mask = ctx.getImageData(0, 0, width, height).data
    for (let pixel = 0; pixel < dose.length; pixel++) {
      dose[pixel] *= 1 - (1 - item.transmission) * mask[pixel * 4 + 3] / 255
    }
  }

  const thin = new Uint8Array(width * height)
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const index = py * width + px
      const nx = (px + 0.5) / width
      const ny = (py + 0.5) / height
      thin[index] = insidePolygon(shape.polygon, nx, ny) && dose[index] >= 0.8 ? 1 : 0
    }
  }
  return thin
}
