import type { PlacedObject, PrintRecord } from '../../../shared/document'
import { materialFor } from '../../materials'

const key = 'cyanotype-atelier-prints'
export const printLimit = 12

function validObject(item: PlacedObject) {
  return item && typeof item.id === 'string' && Boolean(materialFor(item.material)) &&
    [item.x, item.y, item.angle, item.scale, item.transmission].every(Number.isFinite) &&
    item.scale > 0 && item.transmission >= 0 && item.transmission <= 1
}

function validRecord(record: PrintRecord) {
  const plate = record?.recipe?.plate
  return typeof record?.id === 'string' && typeof record.title === 'string' &&
    typeof record.date === 'string' && typeof record.image === 'string' && record.image.startsWith('data:image/png;base64,') &&
    Number.isFinite(record.recipe?.seconds) && Number.isFinite(record.recipe?.intensity) &&
    (plate?.format === 'portrait' || plate?.format === 'landscape') &&
    Array.isArray(plate.objects) && plate.objects.every(validObject)
}

export function loadPrints(): PrintRecord[] {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    return Array.isArray(saved) ? saved.filter(validRecord).slice(0, printLimit) : []
  } catch {
    return []
  }
}

export function writePrints(records: PrintRecord[]) {
  localStorage.setItem(key, JSON.stringify(records))
}
