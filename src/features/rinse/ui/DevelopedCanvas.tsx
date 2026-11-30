import { useEffect, useRef } from 'react'
import type { ExposedSheet } from '../../../shared/document'
import { renderDevelopment } from '../lib/develop'

export function DevelopedCanvas({ sheet, progress }: { sheet: ExposedSheet; progress: number }) {
  const ref = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    if (ref.current) renderDevelopment(sheet, progress, ref.current)
  }, [sheet, progress])
  return <canvas ref={ref} width={sheet.width} height={sheet.height} className="paper-art" aria-label={progress === 1 ? '蓝晒成品' : '冲洗中的纸样'} />
}
