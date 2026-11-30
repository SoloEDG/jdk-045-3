import { Copy, Download, LibraryBig, Plus, Trash2 } from 'lucide-react'
import type { ExposureRecipe, PrintRecord } from '../../../shared/document'
import { ComparePrints } from './ComparePrints'

interface Props {
  prints: PrintRecord[]
  compared: PrintRecord[]
  ready: boolean
  locked: boolean
  error: string
  save: (title: string) => boolean
  remove: (id: string) => void
  compare: (id: string) => void
  restore: (recipe: ExposureRecipe) => void
}

export function CollectionShelf({ prints, compared, ready, locked, error, save, remove, compare, restore }: Props) {
  return <section className="collection" id="collection" aria-labelledby="collection-title">
    <div className="panel-heading">
      <span className="sequence">05</span><h2 id="collection-title">作品收藏</h2><LibraryBig size={17}/><span className="collection-count">{prints.length} 件</span>
      {ready && <form className="save-form" onSubmit={event => {
        event.preventDefault()
        const form = event.currentTarget
        if (save(String(new FormData(form).get('title') ?? ''))) form.reset()
      }}>
        <input aria-label="作品名称" name="title" placeholder="作品名称" maxLength={36}/>
        <button type="submit" className="secondary"><Plus size={15}/>收藏纸样</button>
      </form>}
    </div>
    {error && <p role="alert">{error}</p>}
    {prints.length === 0 ? <p className="empty-shelf">尚无纸样</p> : <div className="print-grid">
      {prints.map(print => <article key={print.id} className="print-card">
        <button type="button" aria-label={`对比${print.title}`} aria-pressed={compared.some(item => item.id === print.id)} className="pick-print" onClick={() => compare(print.id)}>
          <img src={print.image} alt="" />
          <strong>{print.title}</strong>
          <span>{print.recipe.seconds} s · {Math.round(print.recipe.intensity * 100)}%</span>
        </button>
        <div className="tool-actions">
          <button type="button" className="icon-button" aria-label={`复晒${print.title}`} title="用此版复晒" disabled={locked} onClick={() => restore(print.recipe)}><Copy size={15}/></button>
          <a className="icon-button" aria-label={`下载${print.title}`} title="下载 PNG" href={print.image} download={`${print.title}.png`}><Download size={15}/></a>
          <button type="button" className="icon-button" aria-label={`移除${print.title}`} title="移除纸样" onClick={() => remove(print.id)}><Trash2 size={15}/></button>
        </div>
      </article>)}
    </div>}
    <ComparePrints prints={compared}/>
  </section>
}
