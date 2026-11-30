import type { ExposedSheet, ExposureRecipe } from '../../../shared/document'
import { paperSize } from '../../../shared/paper'
import { materialFor, materialMask } from '../../materials'
import { objectToPaper } from '../../layout'

export function illuminate(recipe: ExposureRecipe): ExposedSheet {
  const { width, height } = paperSize(recipe.plate.format)
  const dose = new Float32Array(width * height).fill(recipe.seconds * recipe.intensity)
  const canvas = document.createElement('canvas')
  canvas.width = width
  canvas.height = height
  const ctx = canvas.getContext('2d', { willReadFrequently: true })!
  for (const item of recipe.plate.objects) {
    const [w, h] = materialFor(item.material).size
    ctx.clearRect(0, 0, width, height)
    ctx.save()
    objectToPaper(ctx, item, width, height)
    ctx.drawImage(materialMask(item.material), -w / 2, -h / 2, w, h)
    ctx.restore()
    const mask = ctx.getImageData(0, 0, width, height).data
    for (let pixel = 0; pixel < dose.length; pixel++) {
      dose[pixel] *= 1 - (1 - item.transmission) * mask[pixel * 4 + 3] / 255
    }
  }
  return { ...recipe, width, height, dose }
}
