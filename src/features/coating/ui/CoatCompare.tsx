import { Download, GitCompareArrows } from 'lucide-react'
import type { ExposedSheet } from '../../../shared/document'
import { useMemo } from 'react'
import { planImage } from '../lib/planCanvas'
import type { CoatPlan } from '../lib/types'
import type { PaperShape } from '../lib/shapes'
import { printImage } from '../../rinse'

interface Props {
  shape: PaperShape
  plan: CoatPlan
  sheet: ExposedSheet | null
}

export function CoatCompare({ shape, plan, sheet }: Props) {
  const planPng = useMemo(() => planImage(shape, plan), [shape, plan])
  const resultPng = useMemo(() => (sheet ? printImage(sheet) : null), [sheet])
  return <div className="coat-compare" aria-label="涂布计划与成品对比">
    <div className="compare-heading"><GitCompareArrows size={15}/><span>计划涂布分布 {sheet ? '· 显影结果' : '· 曝光冲洗后在此对照'}</span>
      <a className="icon-button" href={planPng} download="coating-plan.png" aria-label="下载涂布计划图" title="下载计划 PNG"><Download size={14}/></a>
    </div>
    <div className="coat-compare-grid">
      <figure>
        <img src={planPng} alt="涂布刷痕与补液点计划"/>
        <figcaption>涂布计划 · {plan.strokes.length} 笔 / {plan.totalLiquidMl.toFixed(2)} ml</figcaption>
      </figure>
      <figure>
        {resultPng
          ? <img src={resultPng} alt="蓝晒显影结果"/>
          : <div className="result-placeholder">尚无成品</div>}
        <figcaption>{resultPng ? '显影结果' : '完成曝光与冲洗后显示'}</figcaption>
      </figure>
    </div>
  </div>
}
