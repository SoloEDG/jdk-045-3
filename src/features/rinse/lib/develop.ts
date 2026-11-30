import type { ExposedSheet } from '../../../shared/document'
import { clamp } from '../../../shared/paper'

const wet = [119, 118, 72]
const paper = [240, 236, 214]
const blue = [8, 42, 87]

export function renderDevelopment(sheet: ExposedSheet, progress: number, canvas: HTMLCanvasElement) {
  const context = canvas.getContext('2d')!
  const image = context.createImageData(sheet.width, sheet.height)
  for (let pixel = 0; pixel < sheet.dose.length; pixel++) {
    const x = pixel % sheet.width
    const y = Math.floor(pixel / sheet.width)
    const spread = clamp(progress * 1.65 - 0.55 * y / sheet.height - 0.10 * x / sheet.width)
    const depth = 1 - Math.exp(-sheet.dose[pixel] / 5.7)
    const grain = (Math.imul(pixel + 513, 1597334677) >>> 25) % 11 - 5
    for (let channel = 0; channel < 3; channel++) {
      const finished = paper[channel] + (blue[channel] - paper[channel]) * depth + grain
      const latent = wet[channel] - depth * 27 + grain
      image.data[pixel * 4 + channel] = latent + (finished - latent) * spread
    }
    image.data[pixel * 4 + 3] = 255
  }
  context.putImageData(image, 0, 0)
}
