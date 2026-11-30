import type { PaperFormat } from './document'

const sizes = {
  portrait: { width: 360, height: 480, label: '竖幅', millimeters: '150 × 200 mm' },
  landscape: { width: 480, height: 360, label: '横幅', millimeters: '200 × 150 mm' },
}

export function paperSize(format: PaperFormat) {
  return sizes[format]
}

export function clamp(value: number, low = 0, high = 1) {
  return Math.min(high, Math.max(low, value))
}
