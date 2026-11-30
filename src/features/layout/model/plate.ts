import type { MaterialId, Plate, PlacedObject } from '../../../shared/document'
import { materialFor } from '../../materials'

export function placeObject(material: MaterialId, x: number, y: number, angle = 0, scale = 1): PlacedObject {
  return { id: crypto.randomUUID(), material, x, y, angle, scale, transmission: materialFor(material).transmission }
}

export function startingPlate(): Plate {
  return {
    format: 'portrait',
    objects: [
      placeObject('ginkgo', 0.70, 0.34, 32, 1.22),
      placeObject('glass', 0.69, 0.68, -17, 0.82),
      placeObject('fern', 0.38, 0.51, -22, 1.24),
      placeObject('sprig', 0.71, 0.64, 31, 0.85),
    ],
  }
}
