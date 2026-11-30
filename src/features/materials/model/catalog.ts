import type { MaterialId } from '../../../shared/document'

const items = [
  { id: 'fern', name: '蕨叶', group: '植物', transmission: 0.04, size: [174, 276] },
  { id: 'ginkgo', name: '银杏', group: '植物', transmission: 0.12, size: [124, 146] },
  { id: 'sprig', name: '小花枝', group: '植物', transmission: 0.07, size: [112, 206] },
  { id: 'lace', name: '棉线蕾丝', group: '织物', transmission: 0.17, size: [166, 166] },
  { id: 'glass', name: '磨砂玻璃', group: '透光', transmission: 0.53, size: [162, 180] },
  { id: 'gauze', name: '细纱', group: '织物', transmission: 0.67, size: [186, 130] },
] as const

export const materialIds = items.map(item => item.id)

export function materialFor(id: MaterialId) {
  return items.find(item => item.id === id)!
}
