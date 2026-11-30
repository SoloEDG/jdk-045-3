import type { ExposedSheet } from '../../../shared/document'
import { renderDevelopment } from './develop'

export function printImage(sheet: ExposedSheet) {
  const canvas = document.createElement('canvas')
  canvas.width = sheet.width
  canvas.height = sheet.height
  renderDevelopment(sheet, 1, canvas)
  return canvas.toDataURL('image/png')
}
