import { ArrowDownToLine, ArrowUpToLine, Trash2 } from 'lucide-react'
import type { PaperFormat, Plate, PlacedObject } from '../../../shared/document'
import { materialFor } from '../../materials'

interface Props {
  plate: Plate
  selected: string | null
  locked: boolean
  select: (id: string) => void
  format: (format: PaperFormat) => void
  change: (id: string, patch: Partial<PlacedObject>) => void
  reorder: (id: string, front: boolean) => void
  remove: (id: string) => void
}

const settings = [
  { label: '横向位置', key: 'x', min: 0, max: 100, factor: 100, unit: '%' },
  { label: '纵向位置', key: 'y', min: 0, max: 100, factor: 100, unit: '%' },
  { label: '角度', key: 'angle', min: -180, max: 180, factor: 1, unit: '°' },
  { label: '缩放', key: 'scale', min: 30, max: 180, factor: 100, unit: '%' },
  { label: '透光率', key: 'transmission', min: 0, max: 100, factor: 100, unit: '%' },
] as const

export function LayoutControls({ plate, selected, locked, select, format, change, reorder, remove }: Props) {
  const item = plate.objects.find(object => object.id === selected)
  return <fieldset className="layout-controls" disabled={locked}>
    <label className="inline-setting">纸张方向
      <select aria-label="纸张方向" value={plate.format} onChange={event => format(event.target.value as PaperFormat)}>
        <option value="portrait">竖幅</option>
        <option value="landscape">横幅</option>
      </select>
    </label>
    <label className="inline-setting">物件
      <select aria-label="已放置物件" value={selected ?? ''} onChange={event => select(event.target.value)}>
        <option value="">未选中</option>
        {plate.objects.map((object, index) => <option key={object.id} value={object.id}>{index + 1} · {materialFor(object.material).name}</option>)}
      </select>
    </label>
    {item && <div className="object-settings">
      {settings.map(setting => <label className="range-row" key={setting.key}>
        <span>{setting.label}</span><output>{Math.round(item[setting.key] * setting.factor)}{setting.unit}</output>
        <input type="range" aria-label={setting.label} min={setting.min} max={setting.max} value={Math.round(item[setting.key] * setting.factor)}
          onChange={event => change(item.id, { [setting.key]: Number(event.target.value) / setting.factor })} />
      </label>)}
      <div className="tool-actions">
        <button type="button" className="icon-button" title="置于顶层" aria-label="置于顶层" onClick={() => reorder(item.id, true)}><ArrowUpToLine size={15}/></button>
        <button type="button" className="icon-button" title="置于底层" aria-label="置于底层" onClick={() => reorder(item.id, false)}><ArrowDownToLine size={15}/></button>
        <button type="button" className="icon-button" title="移除物件" aria-label="移除物件" onClick={() => remove(item.id)}><Trash2 size={15}/></button>
      </div>
    </div>}
  </fieldset>
}
