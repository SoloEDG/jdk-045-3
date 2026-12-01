import { insidePolygon, narrowestMm, scanlineRuns } from './shapes'
import type { PaperShape } from './shapes'
import type { CoatConflict, CoatPlan, CoatSpec, CoatStroke, RefillPoint } from './types'

interface Piece {
  from: number
  to: number
  far: boolean
}

interface Interval {
  from: number
  to: number
}

const filmMm = 0.08
const loadDipSec = 0.8
const jointFraction = 0.35
const maxConflictPerKind = 12

/** 把一条可涂段按一笔行程切开；狭长纸形从两端交替进入 */
function splitRun(from: number, to: number, maxUnit: number, jointUnit: number, alternateEnds: boolean, stagger = 0): Piece[] {
  const pieces: Piece[] = []
  let lo = from + (alternateEnds ? stagger : 0)
  let hi = to
  let side = 0
  let guard = 0
  // 错位时先补一段从起点到错位位置的短笔
  if (stagger > 0 && lo > from + 0.004) pieces.push({ from, to: lo, far: false })
  while (hi - lo > 0.004 && guard++ < 64) {
    if (!alternateEnds || side % 2 === 0) {
      const end = Math.min(lo + maxUnit, hi)
      pieces.push({ from: lo, to: end, far: false })
      lo = end - (end < hi ? jointUnit : 0)
    } else {
      const start = Math.max(hi - maxUnit, lo)
      pieces.push({ from: start, to: hi, far: true })
      hi = start + (start > lo ? jointUnit : 0)
    }
    side++
  }
  return pieces
}

interface Lane {
  level: number
  runs: Interval[]
}

function buildLanes(shape: PaperShape, axis: 'x' | 'y', spec: CoatSpec): Lane[] {
  const crossMm = axis === 'x' ? shape.backing.heightMm : shape.backing.widthMm

  // 在中线处量纸形截面的物理宽度与归一化范围
  let sectionLo = Infinity
  let sectionHi = -Infinity
  function measureSectionMm(): number {
    for (let s = 0; s <= 120; s++) {
      const cross = s / 120
      const point = axis === 'x' ? { x: 0.5, y: cross } : { x: cross, y: 0.5 }
      if (insidePolygon(shape.polygon, point.x, point.y)) {
        sectionLo = Math.min(sectionLo, cross)
        sectionHi = Math.max(sectionHi, cross)
      }
    }
    return Number.isFinite(sectionLo) ? (sectionHi - sectionLo) * crossMm : crossMm
  }
  // 含斜边的纸形（拱门、L 形等）交给第二遍垂直补道处理，水平道保持常规道距避免叠层
  const sectionMm = shape.narrow
    ? measureSectionMm()
    : crossMm
  const pitchMm = shape.narrow
    ? spec.brushMm
    : spec.brushMm * (1 - spec.overlap)
  const count = Math.max(1, Math.ceil(sectionMm / pitchMm))
  const lanes: Lane[] = []
  const fine = 120
  const d = (spec.brushMm / crossMm) / 3

  // 沿垂直方向扫描，求某条刷道中线处纸形的截面范围
  function crossSection(level: number): { lo: number; hi: number } | null {
    let lo = Infinity
    let hi = -Infinity
    for (let s = 0; s <= fine; s++) {
      const cross = s / fine
      const point = axis === 'x' ? { x: level, y: cross } : { x: cross, y: level }
      if (insidePolygon(shape.polygon, point.x, point.y)) {
        lo = Math.min(lo, cross)
        hi = Math.max(hi, cross)
      }
    }
    return Number.isFinite(lo) ? { lo, hi } : null
  }

  for (let i = 0; i < count; i++) {
    // 狭长纸形的截面只占全幅一小段，道中心映射到截面内部；普通纸形按全幅均分。
    // 均分在形边界留下的缺涂由第二遍补道处理，避免把整刷推出纸外制造浪费
    const level = shape.narrow && sectionLo < Infinity
      ? sectionLo + (i + 0.5) / count * (sectionHi - sectionLo)
      : (i + 0.5) / count
    const section = crossSection(level)
    if (!section) continue
    // 笔段长度以中心线完整扫描为准；边缘采样只用来验证刷幅在该段不会整体出纸
    const margin = (section.hi - section.lo) * 0.12
    const offsets = [
      Math.max(section.lo + margin, level - d),
      level,
      Math.min(section.hi - margin, level + d),
    ]
    const scans = offsets.map(offset => {
      const runs: Interval[] = []
      let open: Interval | null = null
      for (let s = 0; s <= fine; s++) {
        const along = s / fine
        const point = axis === 'x' ? { x: along, y: offset } : { x: offset, y: along }
        if (insidePolygon(shape.polygon, point.x, point.y)) {
          if (!open) open = { from: along, to: along }
          open.to = along
        } else if (open) {
          runs.push(open)
          open = null
        }
      }
      if (open) runs.push(open)
      return runs
    })
    const [edgeA, center, edgeB] = scans
    const sectionMm = (section.hi - section.lo) * crossMm
    // 刷头比截面窄时整段都在纸上，直接采用中心线；形边界的贴边覆盖由足迹 1px 延伸与缺涂容忍处理
    if (spec.brushMm <= sectionMm) {
      if (center.length) lanes.push({ level, runs: center })
      continue
    }
    const validAt = (along: number): boolean =>
      edgeA.some(run => along >= run.from && along <= run.to) &&
      edgeB.some(run => along >= run.from && along <= run.to)
    // 以中心线段为骨架，剔除两个边缘采样都落到纸外的位置（刷幅整体悬空）
    const runs: Interval[] = []
    for (const run of center) {
      let open: Interval | null = null
      for (let s = Math.floor(run.from * fine); s <= Math.ceil(run.to * fine); s++) {
        const along = Math.min(1, s / fine)
        if (validAt(along)) {
          if (!open) open = { from: along, to: along }
          open.to = along
        } else if (open) {
          runs.push(open)
          open = null
        }
      }
      if (open) runs.push(open)
    }
    if (runs.length) lanes.push({ level, runs })
  }
  return lanes
}

export interface PlanInput {
  shape: PaperShape
  spec: CoatSpec
  width: number
  height: number
  /** 薄涂区（透光高、需保住层次）栅格，0/1 */
  thin: Uint8Array
}

export function planCoating(input: PlanInput): CoatPlan {
  const { shape, spec, width, height } = input
  const mmPerPx = shape.backing.widthMm / width
  const pxPerMm = 1 / mmPerPx
  const brushPx = Math.max(2, spec.brushMm * pxPerMm)
  const axis: 'x' | 'y' = shape.narrow ? (shape.longAxis === 'y' ? 'y' : 'x') : 'x'
  const layers = new Int32Array(width * height)
  const lastWet = new Float32Array(width * height).fill(-1)
  const conflicts: CoatConflict[] = []
  const dryCells = new Set<string>()
  const surplusCells = new Set<string>()
  const missCells = new Set<string>()

  const pushConflict = (kind: CoatConflict['kind'], x: number, y: number, detail: string, thin: boolean) => {
    const cell = `${kind}:${Math.floor(x * 40)}:${Math.floor(y * 40)}`
    const seen = kind === 'miss' ? missCells : kind === 'drylap' ? dryCells : surplusCells
    if (seen.has(cell)) return
    seen.add(cell)
    const count = conflicts.filter(item => item.kind === kind).length
    if (count >= maxConflictPerKind) return
    conflicts.push({ kind, x, y, detail, thin })
  }

  // 刷头宽于狭长纸形的窄边：必然出边、积液。普通曲边形的尖点（如拱顶）不算约束，
  // 那里由实际纸外浪费比例来判定
  const narrowest = narrowestMm(shape)
  if (shape.narrow && spec.brushMm > narrowest * 0.95) {
    const probe = scanlineRuns(shape, shape.longAxis === 'y' ? 'x' : 'y', 60)
      .reduce<{ from: number; to: number; level: number } | null>((best, run) =>
        best === null || (run.to - run.from) < (best.to - best.from) ? run : best, null)
    if (probe) {
      pushConflict('surplus',
        shape.longAxis === 'y' ? (probe.from + probe.to) / 2 : probe.level,
        shape.longAxis === 'y' ? probe.level : (probe.from + probe.to) / 2,
        `刷头 ${spec.brushMm}mm 宽于纸形最窄处 ${narrowest.toFixed(1)}mm，液会挤出纸边`, false)
    }
  }

  const primaryAxis: 'x' | 'y' = axis
  const lanes = buildLanes(shape, primaryAxis, spec)
  const spanMmFor = (dir: 'x' | 'y') => dir === 'x' ? shape.backing.widthMm : shape.backing.heightMm
  const maxUnitFor = (dir: 'x' | 'y') => spec.strokeMm / spanMmFor(dir)
  // 狭长多道时缩短湿搭并让接缝在相邻道之间错开半笔，避免接缝区叠出深痕
  const jointFor = (dir: 'x' | 'y') => spec.brushMm * jointFraction / spanMmFor(dir) / (shape.narrow ? 2 : 1)

  interface Candidate {
    level: number
    piece: Piece
    reverse: boolean
    dir: 'x' | 'y'
    orderHint?: number
  }

  const toCandidates = (dir: 'x' | 'y', built: Lane[]): Candidate[] => {
    const out: Candidate[] = []
    built.forEach((lane, laneIndex) => {
      const reverse = laneIndex % 2 === 1
      const stagger = shape.narrow && laneIndex % 2 === 1 ? maxUnitFor(dir) * 0.5 : 0
      for (const run of lane.runs) {
        const pieces = splitRun(run.from, run.to, maxUnitFor(dir), jointFor(dir), shape.narrow && dir === shape.longAxis, stagger)
        const ordered = reverse ? [...pieces].reverse() : pieces
        for (const piece of ordered) out.push({ level: lane.level, piece, reverse, dir })
      }
    })
    return out
  }

  const primaryCandidates = toCandidates(primaryAxis, lanes)

  // 主轴刷完后调用：在固定垂直网格上逐道扫描，只对真正覆盖到缺涂像素的 y 区间生成补笔
  function buildFillCandidates(): Candidate[] {
    // 仅曲边纸形（拱门、L 形凹角等）需要第二遍补道；矩形边界的零星锯齿由缺涂容忍处理
    const hasCurvedEdge = shape.polygon.some((point, index) => {
      const next = shape.polygon[(index + 1) % shape.polygon.length]
      return Math.abs(next.x - point.x) > 0.03 && Math.abs(next.y - point.y) > 0.03
    })
    if (shape.narrow || !hasCurvedEdge) return []
    const crossDir: 'x' | 'y' = primaryAxis === 'x' ? 'y' : 'x'
    const halfBrush = brushPx / 2
    const pitchPx = brushPx * (1 - spec.overlap)
    const laneCount = Math.max(1, Math.ceil(width / pitchPx))
    const out: Candidate[] = []

    for (let lane = 0; lane < laneCount; lane++) {
      const centerX = (lane + 0.5) / laneCount * width
      const x0 = Math.max(0, Math.floor(centerX - halfBrush))
      const x1 = Math.min(width - 1, Math.ceil(centerX + halfBrush))
      // 该刷幅带内每行是否存在纸内缺涂像素
      const gapRows: number[] = []
      for (let py = 0; py < height; py++) {
        let rowGap = false
        for (let px = x0; px <= x1; px++) {
          const nx = (px + 0.5) / width
          const ny = (py + 0.5) / height
          if (insidePolygon(shape.polygon, nx, ny) && layers[py * width + px] === 0) {
            rowGap = true
            break
          }
        }
        if (rowGap) gapRows.push(py)
      }
      if (gapRows.length === 0) continue
      // 把相邻缺涂行归并成连续笔段（允许 1 行间隔，避免栅格抖动产生碎笔）
      const segments: Array<[number, number]> = []
      let segStart = gapRows[0]
      let prev = gapRows[0]
      for (let k = 1; k < gapRows.length; k++) {
        if (gapRows[k] - prev > 2) {
          segments.push([segStart, prev])
          segStart = gapRows[k]
        }
        prev = gapRows[k]
      }
      segments.push([segStart, prev])
      for (const [r0, r1] of segments) {
        const from = Math.max(0.02, (r0 - halfBrush) / height)
        const to = Math.min(0.98, (r1 + halfBrush) / height)
        if (to - from < 0.008) continue
        const pieces = splitRun(from, to, maxUnitFor(crossDir), jointFor(crossDir), false)
        for (const piece of pieces) {
          out.push({ level: centerX / width, piece, reverse: false, dir: crossDir, orderHint: r0 })
        }
      }
    }
    // 越靠近形顶（越早被主轴刷过、越快干透）的补道越先做，缩短回刷间隔
    return out.sort((a, b) => (a.orderHint ?? 0) - (b.orderHint ?? 0))
  }

  const loadMl = spec.strokeMm * spec.brushMm * filmMm / 1000
  let totalLoads = 0
  let insidePaintedPx = 0
  let outsidePaintedPx = 0
  let clock = 0
  const strokes: CoatStroke[] = []

  let order = 0
  function process(list: Candidate[]) {
    list.forEach(candidate => {
      const { level, piece, reverse, dir } = candidate
      const spanMm = spanMmFor(dir)
      const travelFrom = reverse ? piece.to : piece.from
      const travelTo = reverse ? piece.from : piece.to
      const fromNorm = dir === 'x' ? { x: travelFrom, y: level } : { x: level, y: travelFrom }
      const toNorm = dir === 'x' ? { x: travelTo, y: level } : { x: level, y: travelTo }
      const lengthUnit = Math.abs(travelTo - travelFrom)
      const lengthMm = lengthUnit * spanMm
      const loadCount = Math.max(1, Math.ceil(lengthMm / spec.strokeMm - 1e-9))
      totalLoads += loadCount

      const refills: RefillPoint[] = []
      for (let load = 1; load < loadCount; load++) {
        const atMm = spec.strokeMm * load
        const t = atMm / lengthMm
        refills.push({
          x: fromNorm.x + (toNorm.x - fromNorm.x) * t,
          y: fromNorm.y + (toNorm.y - fromNorm.y) * t,
          atMm,
        })
      }

      const durationSec = lengthMm / spec.speedMmS + loadDipSec * loadCount
      const startAt = clock
      const endAt = startAt + durationSec

      // 矩形刷幅足迹：垂直刷向的两侧按半刷宽覆盖；行进方向只外扩 1 个像素，
      // 形边界的贴边覆盖由刷道扫描段的 pad 保证，避免整刷推出纸外造成浪费
      const half = brushPx / 2
      const ax = Math.min(fromNorm.x, toNorm.x) * width
      const bx = Math.max(fromNorm.x, toNorm.x) * width
      const ay = Math.min(fromNorm.y, toNorm.y) * height
      const by = Math.max(fromNorm.y, toNorm.y) * height
      const x0 = Math.max(0, Math.floor(ax - (dir === 'y' ? half : 1)))
      const x1 = Math.min(width - 1, Math.ceil(bx + (dir === 'y' ? half : 1)))
      const y0 = Math.max(0, Math.floor(ay - (dir === 'x' ? half : 1)))
      const y1 = Math.min(height - 1, Math.ceil(by + (dir === 'x' ? half : 1)))
      for (let py = y0; py <= y1; py++) {
        for (let px = x0; px <= x1; px++) {
          const index = py * width + px
          const nx = (px + 0.5) / width
          const ny = (py + 0.5) / height
          const onPaper = insidePolygon(shape.polygon, nx, ny)
          if (onPaper) {
            insidePaintedPx++
            if (lastWet[index] >= 0 && startAt - lastWet[index] > spec.openSec) {
              pushConflict('drylap', nx, ny,
                `回刷间隔 ${(startAt - lastWet[index]).toFixed(1)}s 超过保湿时间 ${spec.openSec}s，跨干边会留两层深痕`,
                input.thin[index] === 1)
            }
            layers[index]++
            lastWet[index] = endAt
          } else {
            outsidePaintedPx++
          }
        }
      }
      clock = endAt
      strokes.push({
        id: order++,
        from: fromNorm,
        to: toNorm,
        horizontal: dir === 'x',
        lengthMm,
        loadCount,
        refills,
        startAt,
        durationSec,
        farEntry: piece.far,
      })
    })
  }

  process(primaryCandidates)
  // 主轴完成后，依据真实缺涂生成曲边补道并继续刷
  process(buildFillCandidates())

  // 缺涂与余液扫描，按粗格聚类。边缘一个刷宽半径内的缺涂属于搭接容忍区（栅格锯齿/贴边），
  // 只有离形边界足够远、四周都在纸内的内部缺涂才当真缺涂
  const edgeTol = Math.max(1, Math.round(brushPx * 0.55))
  const distanceToEdge = (px: number, py: number): number => {
    for (let radius = 0; radius <= edgeTol; radius++) {
      for (let dx = -radius; dx <= radius; dx++) {
        for (let dy = -radius; dy <= radius; dy++) {
          if (Math.max(Math.abs(dx), Math.abs(dy)) !== radius) continue
          const x = px + dx
          const y = py + dy
          if (x < 0 || y < 0 || x >= width || y >= height ||
            !insidePolygon(shape.polygon, (x + 0.5) / width, (y + 0.5) / height)) {
            return radius
          }
        }
      }
    }
    return edgeTol + 1
  }
  const isInterior = (px: number, py: number): boolean => distanceToEdge(px, py) > edgeTol

  let maskCount = 0
  let covered = 0
  for (let py = 0; py < height; py++) {
    for (let px = 0; px < width; px++) {
      const nx = (px + 0.5) / width
      const ny = (py + 0.5) / height
      if (!insidePolygon(shape.polygon, nx, ny)) continue
      const index = py * width + px
      maskCount++
      if (layers[index] > 0) covered++
      const thin = input.thin[index] === 1
      if (layers[index] === 0 && isInterior(px, py)) {
        pushConflict('miss', nx, ny, thin ? '薄涂区缺涂：显影层次会断档' : '该区域没有任何刷痕覆盖', thin)
      } else if (layers[index] >= 5) {
        pushConflict('surplus', nx, ny,
          thin ? '薄涂区叠到五层以上，暗部会压死、层次丢失' : '多道刷痕在此积液，干燥后留下深色斑', thin)
      }
    }
  }

  const pxAreaMm2 = mmPerPx * mmPerPx
  const q = loadMl / (spec.strokeMm * spec.brushMm)
  const onPaperMl = insidePaintedPx * pxAreaMm2 * q
  const wasteMl = outsidePaintedPx * pxAreaMm2 * q
  // 用「纸外面积 / 纸面面积」作判据，与栅格分辨率无关（用占总涂刷比会在低分辨率下被放大）
  const wasteToShape = maskCount === 0 ? 0 : outsidePaintedPx / maskCount
  // 刷头能放进最窄截面时，纸外刷幅属于可避免的浪费；刷头本身比窄边宽时，
  // 溢出是物理必然（已由窄边检查/统计体现），不再重复报错。
  // 边缘搭接本就允许少量出纸，只有纸外面积超过纸面 10% 才判定为浪费冲突
  const brushFits = spec.brushMm <= narrowestMm(shape)
  if (brushFits && wasteToShape > 0.10) {
    const worst = strokes.find(stroke => stroke.farEntry) ?? strokes[0]
    if (worst) {
      pushConflict('surplus', worst.from.x, worst.from.y,
        `纸外刷幅约占纸面 ${(wasteToShape * 100).toFixed(1)}%，建议换窄刷头或调整道距`, false)
    }
  }

  return {
    feasible: conflicts.length === 0 && maskCount > 0,
    strokes,
    conflicts,
    layers,
    width,
    height,
    mmPerPx,
    totalLiquidMl: totalLoads * loadMl,
    onPaperMl,
    wasteMl,
    durationSec: clock,
    coveredRatio: maskCount === 0 ? 0 : covered / maskCount,
    params: spec,
  }
}
