export interface Point {
  x: number
  y: number
}

/** 涂布工艺参数（长度单位 mm，时间单位 s） */
export interface CoatSpec {
  /** 刷头实际有效宽度 */
  brushMm: number
  /** 蘸一次液可以连续刷过的最大行程 */
  strokeMm: number
  /** 回刷前已涂边缘保持湿润的时间（开放时间） */
  openSec: number
  /** 运刷速度 */
  speedMmS: number
  /** 相邻刷痕搭接比例 0..0.45 */
  overlap: number
}

export const defaultSpec: CoatSpec = {
  brushMm: 18,
  strokeMm: 90,
  openSec: 14,
  speedMmS: 26,
  overlap: 0.15,
}

export type ConflictKind = 'miss' | 'drylap' | 'surplus'

export interface CoatConflict {
  kind: ConflictKind
  /** 归一化坐标 0..1，用于在纸面上标注 */
  x: number
  y: number
  detail: string
  /** 是否落在需要保住层次的薄涂区 */
  thin: boolean
}

export interface RefillPoint {
  x: number
  y: number
  /** 距本笔起点的行程 mm */
  atMm: number
}

export interface CoatStroke {
  id: number
  /** 归一化起止点 */
  from: Point
  to: Point
  horizontal: boolean
  lengthMm: number
  /** 本笔需要的蘸液次数（含起笔） */
  loadCount: number
  refills: RefillPoint[]
  /** 计划开工时刻（相对首张纸面的秒数） */
  startAt: number
  durationSec: number
  /** 狭长纸形中从远端进入的笔 */
  farEntry: boolean
}

export interface CoatPlan {
  feasible: boolean
  strokes: CoatStroke[]
  conflicts: CoatConflict[]
  /** 每个纸面像素累积的涂层层数（0 = 缺涂） */
  layers: Int32Array
  width: number
  height: number
  mmPerPx: number
  totalLiquidMl: number
  onPaperMl: number
  wasteMl: number
  durationSec: number
  coveredRatio: number
  params: CoatSpec
}
