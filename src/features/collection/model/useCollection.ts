import { useState } from 'react'
import type { ExposureRecipe, PrintRecord } from '../../../shared/document'
import { loadPrints, printLimit, writePrints } from './storage'

export function useCollection() {
  const [prints, setPrints] = useState(loadPrints)
  const [compareIds, setCompareIds] = useState<string[]>([])
  const [error, setError] = useState('')
  function commit(next: PrintRecord[]) {
    try {
      writePrints(next)
      setPrints(next)
      setError('')
      return true
    } catch {
      setError('浏览器空间不足，请先移除一张纸样。')
      return false
    }
  }
  return {
    prints, error,
    compared: compareIds.flatMap(id => prints.filter(print => print.id === id)),
    save: (recipe: ExposureRecipe, image: string, title: string) => {
      if (prints.length >= printLimit) {
        setError(`作品册已满（${printLimit} 件），请先移除一张。`)
        return false
      }
      const record = { id: crypto.randomUUID(), title: title.trim() || '未命名纸样', date: new Date().toISOString(), recipe, image }
      return commit([record, ...prints])
    },
    remove: (id: string) => {
      if (commit(prints.filter(print => print.id !== id))) setCompareIds(ids => ids.filter(item => item !== id))
    },
    compare: (id: string) => setCompareIds(ids => ids.includes(id) ? ids.filter(item => item !== id) : [...ids.slice(-1), id]),
  }
}
