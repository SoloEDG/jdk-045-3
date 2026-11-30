import type { MaterialId } from '../../../shared/document'
import { materialFor } from '../model/catalog'
import { fern, ginkgo, sprig } from './botanicals'
import { gauze, glass, lace } from './textures'

const paint = { fern, ginkgo, sprig, gauze, glass, lace }
const masks = new Map<MaterialId, HTMLCanvasElement>()

export function materialMask(id: MaterialId) {
  const cached = masks.get(id)
  if (cached) return cached
  const [width, height] = materialFor(id).size
  const canvas = document.createElement('canvas')
  canvas.width = width * 2
  canvas.height = height * 2
  const context = canvas.getContext('2d')!
  context.translate(width, height)
  context.scale(2, 2)
  context.fillStyle = 'white'
  context.strokeStyle = 'white'
  paint[id](context)
  masks.set(id, canvas)
  return canvas
}
