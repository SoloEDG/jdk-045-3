import { Droplets } from 'lucide-react'

export function RinseDesk({ available, running, progress, start }: { available: boolean; running: boolean; progress: number; start: () => void }) {
  const percent = Math.round(progress * 100)
  const label = progress === 1 ? '冲洗完成' : running ? '显影中' : '开始冲洗'
  return <section className="rinse-desk" aria-labelledby="rinse-title">
    <div className="panel-heading"><span className="sequence">04</span><h2 id="rinse-title">冲洗显影</h2><Droplets size={17}/></div>
    <div className="progress-row"><progress aria-label="冲洗进度" value={progress} max={1}/><span>{percent}%</span></div>
    <button type="button" className="secondary" disabled={!available || running || progress === 1} onClick={start}><Droplets size={15}/>{label}</button>
  </section>
}
