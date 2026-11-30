import { useEffect, useRef } from 'react'
import { Plus } from 'lucide-react'
import type { MaterialId } from '../../../shared/document'
import { materialFor, materialIds } from '../model/catalog'
import { materialMask } from '../lib/mask'

function MaterialSample({ material }: { material: MaterialId }) {
  const canvas = useRef<HTMLCanvasElement>(null)
  useEffect(() => {
    const mask = materialMask(material)
    const ctx = canvas.current!.getContext('2d')!
    const fit = Math.min(56 / mask.width, 64 / mask.height)
    ctx.clearRect(0, 0, 72, 72)
    ctx.drawImage(mask, (72 - mask.width * fit) / 2, (72 - mask.height * fit) / 2, mask.width * fit, mask.height * fit)
  }, [material])
  return <canvas ref={canvas} width={72} height={72} aria-hidden="true" />
}

export function MaterialShelf({ add, disabled }: { add: (id: MaterialId) => void; disabled: boolean }) {
  return (
    <section className="material-shelf" aria-labelledby="materials-title">
      <div className="panel-heading">
        <span className="sequence">01</span>
        <h2 id="materials-title">物件素材</h2>
      </div>
      <div className="material-grid">
        {materialIds.map(id => {
          const material = materialFor(id)
          return (
            <button key={id} className="material" type="button" onClick={() => add(id)} disabled={disabled} aria-label={`添加${material.name}`}>
              <span className={`material-swatch swatch-${id}`}>
                <MaterialSample material={id} />
                <Plus size={13} className="material-add" />
              </span>
              <strong>{material.name}</strong>
              <span className="material-meta">{Math.round(material.transmission * 100)}% 透光</span>
            </button>
          )
        })}
      </div>
    </section>
  )
}
