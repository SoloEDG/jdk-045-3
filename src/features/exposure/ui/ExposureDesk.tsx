import { Pause, Play, Sun } from 'lucide-react'
import type { Timer } from '../model/clock'

interface Props {
  seconds: number
  intensity: number
  timer: Timer
  locked: boolean
  blocked?: boolean
  blockedNote?: string
  setSeconds: (n: number) => void
  setIntensity: (n: number) => void
  start: () => void
  pause: () => void
  resume: () => void
}

export function ExposureDesk(props: Props) {
  const { seconds, intensity, timer, locked, blocked = false, blockedNote, setSeconds, setIntensity, start, pause, resume } = props
  const running = timer.phase === 'running'
  const paused = timer.phase === 'paused'
  return <section className="exposure-desk" aria-labelledby="exposure-title">
    <div className="panel-heading"><span className="sequence">03</span><h2 id="exposure-title">曝光控制</h2><Sun size={17}/></div>
    <label className="range-row">
      <span>曝光时长</span><output>{seconds} s</output>
      <input type="range" aria-label="曝光时长" min={2} max={32} value={seconds} disabled={locked || paused} onChange={e => setSeconds(Number(e.target.value))}/>
    </label>
    <label className="range-row">
      <span>灯光强度</span><output>{Math.round(intensity * 100)}%</output>
      <input type="range" aria-label="灯光强度" min={20} max={100} value={Math.round(intensity * 100)} disabled={locked || paused} onChange={e => setIntensity(Number(e.target.value) / 100)}/>
    </label>
    <div className="progress-row"><progress aria-label="曝光进度" value={timer.elapsed} max={timer.target || seconds}/><span>{timer.elapsed.toFixed(1)} s</span></div>
    {running ? <button type="button" className="primary" onClick={pause}><Pause size={15}/>暂停曝光</button>
      : paused ? <button type="button" className="primary" onClick={resume}><Play size={15}/>继续曝光</button>
      : <button type="button" className="primary" disabled={locked || blocked} onClick={start}><Sun size={16}/>开启曝光</button>}
    {blocked && <p className="gate-note" role="note">{blockedNote ?? '请先在涂布页确认可行的涂布布局'}</p>}
  </section>
}
