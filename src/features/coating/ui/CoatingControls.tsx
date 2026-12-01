import { AlertTriangle, CheckCircle2, CircleCheck, Pause, Play, RotateCcw, StepBack, StepForward } from 'lucide-react'
import type { CoatConflict, CoatPlan, CoatSpec } from '../lib/types'
import { paperShapes, type PaperShape } from '../lib/shapes'

interface Props {
  shape: PaperShape
  shapeId: string
  selectShape: (id: string) => void
  spec: CoatSpec
  change: (patch: Partial<CoatSpec>) => void
  plan: CoatPlan
  confirmed: boolean
  disabled: boolean
  onConfirm: () => void
  onReopen: () => void
  step: number
  totalSteps: number
  playing: boolean
  onPlay: () => void
  onStep: (step: number) => void
  highlight: CoatConflict['kind'] | null
  setHighlight: (kind: CoatConflict['kind'] | null) => void
}

const ranges = [
  { label: '刷头实际宽度', key: 'brushMm', min: 6, max: 30, step: 1, unit: 'mm' },
  { label: '一笔带液行程', key: 'strokeMm', min: 30, max: 200, step: 5, unit: 'mm' },
  { label: '边缘保湿时间', key: 'openSec', min: 4, max: 40, step: 1, unit: 's' },
  { label: '运刷速度', key: 'speedMmS', min: 10, max: 80, step: 1, unit: 'mm/s' },
  { label: '搭接比例', key: 'overlap', min: 0, max: 40, step: 1, unit: '%', factor: 100 },
] as const

const kindLabel: Record<CoatConflict['kind'], string> = {
  miss: '缺涂',
  drylap: '干搭',
  surplus: '余液',
}

function count(plan: CoatPlan, kind: CoatConflict['kind']) {
  return plan.conflicts.filter(item => item.kind === kind).length
}

export function CoatingControls(props: Props) {
  const { shape, shapeId, selectShape, spec, change, plan, confirmed, disabled, onConfirm, onReopen, step, totalSteps, playing, onPlay, onStep, highlight, setHighlight } = props
  const kinds: CoatConflict['kind'][] = ['miss', 'drylap', 'surplus']
  return <section className="coating-desk" aria-labelledby="coating-title">
    <div className="panel-heading"><span className="sequence">02a</span><h2 id="coating-title">手工涂布</h2><CircleCheck size={17}/></div>

    <label className="inline-setting">可涂纸形
      <select aria-label="可涂纸形" value={shapeId} disabled={disabled} onChange={event => selectShape(event.target.value)}>
        {paperShapes.map(item => <option key={item.id} value={item.id}>{item.name}{item.narrow ? ' · 狭长' : ''}</option>)}
      </select>
    </label>
    <p className="shape-hint">{shape.hint}</p>

    <fieldset className="coating-ranges" disabled={disabled}>
      {ranges.map(item => {
        const factor = 'factor' in item ? item.factor : 1
        const value = Math.round(spec[item.key] * factor)
        return <label className="range-row" key={item.key}>
          <span>{item.label}</span><output>{value}{item.unit}</output>
          <input type="range" aria-label={item.label} min={item.min} max={item.max} step={item.step} value={value}
            onChange={event => change({ [item.key]: Number(event.target.value) / factor } as Partial<CoatSpec>)} />
        </label>
      })}
    </fieldset>

    <dl className="coating-stats">
      <div><dt>刷痕数</dt><dd>{plan.strokes.length}</dd></div>
      <div><dt>蘸液次数</dt><dd>{plan.strokes.reduce((sum, stroke) => sum + stroke.loadCount, 0)}</dd></div>
      <div><dt>涂布用时</dt><dd>{plan.durationSec.toFixed(1)} s</dd></div>
      <div><dt>总耗液</dt><dd>{plan.totalLiquidMl.toFixed(2)} ml</dd></div>
      <div><dt>纸外浪费</dt><dd className={plan.wasteMl > plan.totalLiquidMl * 0.05 ? 'warn' : ''}>{plan.wasteMl.toFixed(2)} ml</dd></div>
      <div><dt>覆盖率</dt><dd className={plan.coveredRatio < 0.995 ? 'warn' : ''}>{(plan.coveredRatio * 100).toFixed(1)}%</dd></div>
    </dl>

    <div className="conflict-filter" role="group" aria-label="冲突筛选">
      {kinds.map(kind => {
        const n = count(plan, kind)
        return <button key={kind} type="button" className={`chip chip-${kind}${highlight === kind ? ' on' : ''}`}
          aria-pressed={highlight === kind} disabled={n === 0}
          onClick={() => setHighlight(highlight === kind ? null : kind)}>
          <AlertTriangle size={13}/>{kindLabel[kind]} {n}
        </button>
      })}
    </div>

    {plan.conflicts.length > 0 && <ul className="conflict-list">
      {plan.conflicts.map((conflict, index) => <li key={index} className={`conflict-row ${conflict.thin ? 'is-thin' : ''}`}>
        <button type="button" onClick={() => setHighlight(conflict.kind)}>
          <span className={`dot dot-${conflict.kind}`}/>
          <span>{conflict.detail}{conflict.thin && <em>（薄涂区）</em>}</span>
        </button>
      </li>)}
    </ul>}

    <div className="replay-row" aria-label="刷痕回放">
      <button type="button" className="icon-button" aria-label="回到首笔" onClick={() => onStep(0)}><RotateCcw size={15}/></button>
      <button type="button" className="icon-button" aria-label="上一笔" onClick={() => onStep(step - 1)} disabled={step === 0}><StepBack size={15}/></button>
      <button type="button" className="secondary replay-play" onClick={onPlay} disabled={totalSteps === 0}>
        {playing ? <Pause size={15}/> : <Play size={15}/>}{playing ? '暂停' : '演示'}
      </button>
      <button type="button" className="icon-button" aria-label="下一笔" onClick={() => onStep(step + 1)} disabled={step >= totalSteps}><StepForward size={15}/></button>
      <output className="replay-count">{step}/{totalSteps} 笔</output>
    </div>

    {confirmed
      ? <button type="button" className="secondary confirm-btn" onClick={onReopen}><CheckCircle2 size={15}/>计划已确认，可去曝光（点此修改）</button>
      : <button type="button" className="primary confirm-btn" disabled={disabled || !plan.feasible} onClick={onConfirm}>
        <CircleCheck size={15}/>{plan.feasible ? '确认涂布布局' : '存在冲突，无法确认'}
      </button>}
    {!plan.feasible && <p className="confirm-note"><AlertTriangle size={13}/>先按冲突标记调整刷头宽度、道距或保湿时间。</p>}
    {plan.feasible && !confirmed && <p className="confirm-note ok"><CheckCircle2 size={13}/>当前参数无缺涂、干搭与余液冲突。</p>}
  </section>
}
