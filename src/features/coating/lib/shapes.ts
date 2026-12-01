import type { Point } from './types'

export interface PaperShape {
  id: string
  name: string
  /** 归一化多边形（0..1，y 轴向下），首尾不必重合 */
  polygon: Point[]
  /** 衬纸物理尺寸 mm */
  backing: { widthMm: number; heightMm: number; format: 'portrait' | 'landscape' }
  /** 狭长纸形：必须从两端进入，逐行网格会留断带 */
  narrow: boolean
  /** 长边方向 */
  longAxis: 'x' | 'y'
  hint: string
}

const rect = (x0: number, y0: number, x1: number, y1: number): Point[] => [
  { x: x0, y: y0 }, { x: x1, y: y0 }, { x: x1, y: y1 }, { x: x0, y: y1 },
]

export const paperShapes: PaperShape[] = [
  {
    id: 'rect-p', name: '竖幅整纸', polygon: rect(0.07, 0.05, 0.93, 0.95),
    backing: { widthMm: 150, heightMm: 200, format: 'portrait' }, narrow: false, longAxis: 'y',
    hint: '常规矩形，蛇形逐道搭接即可',
  },
  {
    id: 'rect-l', name: '横幅整纸', polygon: rect(0.05, 0.08, 0.95, 0.92),
    backing: { widthMm: 200, heightMm: 150, format: 'landscape' }, narrow: false, longAxis: 'x',
    hint: '横向刷道更少折返，注意右缘保湿',
  },
  {
    id: 'strip-v', name: '狭长书签', polygon: rect(0.39, 0.04, 0.61, 0.96),
    backing: { widthMm: 150, heightMm: 200, format: 'portrait' }, narrow: true, longAxis: 'y',
    hint: '长度超过一笔行程，需上下两端交替进入',
  },
  {
    id: 'strip-h', name: '横幅细条', polygon: rect(0.05, 0.42, 0.95, 0.58),
    backing: { widthMm: 200, heightMm: 150, format: 'landscape' }, narrow: true, longAxis: 'x',
    hint: '横向长条，从左右两端向中间收口',
  },
  {
    id: 'arch', name: '拱门纸',
    polygon: [
      { x: 0.12, y: 0.95 }, { x: 0.12, y: 0.32 }, { x: 0.15, y: 0.22 },
      { x: 0.24, y: 0.13 }, { x: 0.37, y: 0.065 }, { x: 0.5, y: 0.045 },
      { x: 0.63, y: 0.065 }, { x: 0.76, y: 0.13 }, { x: 0.85, y: 0.22 },
      { x: 0.88, y: 0.32 }, { x: 0.88, y: 0.95 },
    ],
    backing: { widthMm: 150, heightMm: 200, format: 'portrait' }, narrow: false, longAxis: 'y',
    hint: '顶部拱形逐道变短，刷道按实际可涂长度裁切',
  },
  {
    id: 'lshape', name: 'L 形裁片',
    polygon: [
      { x: 0.1, y: 0.1 }, { x: 0.4, y: 0.1 }, { x: 0.4, y: 0.55 },
      { x: 0.9, y: 0.55 }, { x: 0.9, y: 0.9 }, { x: 0.1, y: 0.9 },
    ],
    backing: { widthMm: 200, heightMm: 150, format: 'landscape' }, narrow: false, longAxis: 'x',
    hint: '凹角两侧刷道长度突变，网格直填会在肩部漏涂',
  },
]

export function shapeFor(id: string): PaperShape {
  return paperShapes.find(shape => shape.id === id) ?? paperShapes[0]
}

/** 射线法判断归一化点是否在多边形内 */
export function insidePolygon(polygon: Point[], x: number, y: number): boolean {
  let inside = false
  for (let i = 0, j = polygon.length - 1; i < polygon.length; j = i++) {
    const a = polygon[i]
    const b = polygon[j]
    const cross = (a.y > y) !== (b.y > y) &&
      x < (b.x - a.x) * (y - a.y) / (b.y - a.y) + a.x
    if (cross) inside = !inside
  }
  return inside
}

export interface ScanRun {
  /** 扫描线索引 */
  index: number
  /** 起止的归一化坐标（沿扫描轴） */
  from: number
  to: number
  /** 扫描线位置的归一化垂直坐标 */
  level: number
}

/**
 * 生成平行于 x 或 y 轴的扫描线覆盖段。
 * axis='x'：刷道水平，扫描线沿 x；axis='y'：刷道竖直。
 */
export function scanlineRuns(shape: PaperShape, axis: 'x' | 'y', count: number): ScanRun[] {
  const runs: ScanRun[] = []
  const polygon = shape.polygon
  for (let i = 0; i < count; i++) {
    const level = (i + 0.5) / count
    let lo = Infinity
    let hi = -Infinity
    for (let k = 0; k < polygon.length; k++) {
      const a = polygon[k]
      const b = polygon[(k + 1) % polygon.length]
      const va = axis === 'x' ? a.y : a.x
      const vb = axis === 'x' ? b.y : b.x
      if ((va <= level && vb > level) || (vb <= level && va > level)) {
        const along = (axis === 'x' ? a.x : a.y) +
          (level - va) * ((axis === 'x' ? b.x - a.x : b.y - a.y)) / (vb - va)
        lo = Math.min(lo, along)
        hi = Math.max(hi, along)
      }
    }
    if (Number.isFinite(lo) && hi - lo > 0.002) {
      runs.push({ index: i, from: lo, to: hi, level })
    }
  }
  return runs
}

/** 估算纸形最窄处的物理宽度 mm */
export function narrowestMm(shape: PaperShape): number {
  const vertical = scanlineRuns(shape, 'x', 120)
  const horizontal = scanlineRuns(shape, 'y', 120)
  const wMm = shape.backing.widthMm
  const hMm = shape.backing.heightMm
  const minV = Math.min(...vertical.map(run => (run.to - run.from) * wMm))
  const minH = Math.min(...horizontal.map(run => (run.to - run.from) * hMm))
  return Math.min(minV, minH)
}
