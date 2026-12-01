import { Droplet, MoveUpRight } from 'lucide-react'
import type { CoatPlan } from '../lib/types'

export function StrokeSteps({ plan, active, select }: { plan: CoatPlan; active: number; select: (id: number) => void }) {
  if (!plan.strokes.length) return <p className="empty-shelf">当前纸形没有可行刷道。</p>
  return <ol className="stroke-steps" aria-label="按顺序的刷痕操作">
    {plan.strokes.map(stroke => <li key={stroke.id}>
      <button type="button" className={stroke.id === active ? 'on' : ''} onClick={() => select(stroke.id)}>
        <span className="step-no">{stroke.id + 1}</span>
        <span className="step-body">
          <span className="step-line">
            {stroke.horizontal ? '水平' : '竖直'}刷 {stroke.lengthMm.toFixed(0)} mm
            {stroke.farEntry && <span className="far-tag"><MoveUpRight size={12}/>远端进入</span>}
            <span className="step-time">t={stroke.startAt.toFixed(1)}s</span>
          </span>
          <span className="step-sub">
            蘸液 ×{stroke.loadCount}
            {stroke.refills.map((drop, index) =>
              <span key={index} className="refill-tag"><Droplet size={11}/>第 {drop.atMm.toFixed(0)} mm 补液</span>)}
          </span>
        </span>
      </button>
    </li>)}
  </ol>
}
