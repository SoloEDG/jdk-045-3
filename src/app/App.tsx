import { Aperture, Brush, FlaskConical, Frame, Layers3, LibraryBig } from 'lucide-react'
import { MaterialShelf } from '../features/materials'
import { LayoutControls, PaperCanvas } from '../features/layout'
import { ExposureDesk } from '../features/exposure'
import { DevelopedCanvas, RinseDesk } from '../features/rinse'
import { CollectionShelf } from '../features/collection'
import { CoatCompare, CoatingCanvas, CoatingControls, StrokeSteps } from '../features/coating'
import { paperSize } from '../shared/paper'
import { useDarkroom } from './useDarkroom'

export function App() {
  const room = useDarkroom()
  const showing = room.view === 'print' && room.sheet
  const coating = room.coating
  const format = paperSize(showing ? showing.plate.format : room.plate.format)
  const status = room.exposure.timer.phase === 'running' ? '曝光中'
    : room.exposure.timer.phase === 'paused' ? '曝光已暂停'
    : room.rinse.running ? '显影中' : showing ? room.rinse.progress === 1 ? '已显影' : '待冲洗'
      : room.view === 'coating' ? coating.confirmed ? '涂布已确认' : '涂布规划' : '排版中'

  return <>
    <header className="masthead">
      <div className="brand"><Aperture size={26}/><span>日光印相室</span></div>
      <nav aria-label="工作区"><a href="#workbench" className="on"><Frame size={15}/>印相台</a><a href="#collection"><LibraryBig size={15}/>作品册</a></nav>
      <span className="lab-label"><FlaskConical size={15}/> CYANOTYPE STUDIO</span>
    </header>
    <main>
      <div className="work-title" id="workbench">
        <h1>蓝晒暗房</h1><span className="status" role="status">{status}</span>
      </div>
      <div className="workbench">
        <MaterialShelf add={room.add} disabled={room.locked}/>
        <section className="paper-station" aria-labelledby="paper-title">
          <div className="panel-heading"><span className="sequence">02</span><h2 id="paper-title">感光纸</h2><span className="paper-size">{format.millimeters}</span></div>
          <div className="view-tabs" aria-label="纸样视图">
            <button aria-pressed={room.view === 'layout'} onClick={() => { room.setView('layout'); room.setShowPrint(false) }}><Layers3 size={14}/>布局</button>
            <button aria-pressed={room.view === 'coating'} onClick={() => room.setView('coating')}><Brush size={14}/>涂布{!coating.confirmed && <span className="tab-dot"/>}</button>
            <button aria-pressed={room.view === 'print'} disabled={!room.sheet} onClick={() => room.setView('print')}><FlaskConical size={14}/>显影</button>
          </div>
          <div className="paper-bed">
            <div className={`paper-border ${format.label === '横幅' ? 'wide' : ''}`}>
              {room.view === 'print' && room.sheet
                ? <DevelopedCanvas sheet={room.sheet} progress={room.rinse.progress}/>
                : room.view === 'coating'
                  ? <CoatingCanvas shape={coating.shape} plan={coating.plan} replayUntil={coating.replayUntil}
                    selected={room.selectedStroke} highlight={room.conflictHighlight} onSelectStroke={room.selectStroke}/>
                  : <PaperCanvas plate={room.plate} selected={room.selected} locked={room.locked} select={room.select} edit={room.edit}/>}
            </div>
          </div>
          {room.view === 'coating'
            ? <div className="paper-caption"><span>{coating.shape.name} · 刷头 {coating.spec.brushMm}mm · 保湿 {coating.spec.openSec}s</span>
              <span>{coating.plan.feasible ? '刷痕计划可行' : `${coating.plan.conflicts.length} 处冲突`}</span></div>
            : <div className="paper-caption"><span>{format.label} · {showing ? showing.plate.objects.length : room.plate.objects.length} 个物件</span><span>{showing ? '蓝晒纸样' : '接触印相版'}</span></div>}
          {room.view === 'coating' && <div className="coating-lower">
            <StrokeSteps plan={coating.plan} active={room.selectedStroke ?? coating.step} select={room.selectStroke}/>
            <CoatCompare shape={coating.shape} plan={coating.plan} sheet={room.sheet}/>
          </div>}
        </section>
        <aside className="bench-controls" aria-label="暗房控制">
          {room.view === 'coating' && <CoatingControls
            shape={coating.shape} shapeId={coating.shapeId} selectShape={coating.setShapeId}
            spec={coating.spec} change={coating.updateSpec} plan={coating.plan} confirmed={coating.confirmed}
            disabled={room.locked} onConfirm={() => coating.confirm()} onReopen={coating.reopen}
            step={coating.step} totalSteps={coating.totalSteps} playing={coating.playing}
            onPlay={coating.togglePlay} onStep={coating.setStep}
            highlight={room.conflictHighlight} setHighlight={room.setConflictHighlight}/>}
          <ExposureDesk seconds={room.seconds} intensity={room.intensity} timer={room.exposure.timer} locked={room.locked}
            blocked={!coating.confirmed && room.view !== 'print'} blockedNote={coating.plan.feasible ? '请先在涂布页确认布局' : '涂布计划存在冲突，无法曝光'}
            setSeconds={room.setSeconds} setIntensity={room.setIntensity} start={room.expose} pause={room.exposure.pause} resume={room.exposure.resume}/>
          <RinseDesk available={Boolean(room.sheet)} running={room.rinse.running} progress={room.rinse.progress} start={() => {
            room.setShowPrint(true)
            room.rinse.start()
          }}/>
          <div className="layout-section">
            <h2>纸面设置</h2>
            <LayoutControls plate={room.plate} selected={room.selected} locked={room.locked} select={id => {
              room.select(id || null)
              room.setShowPrint(false)
              room.setView('layout')
            }} format={format => {
              room.format(format)
              room.setShowPrint(false)
            }} change={room.edit} reorder={room.reorder} remove={room.remove}/>
          </div>
        </aside>
        <CollectionShelf prints={room.collection.prints} compared={room.collection.compared} ready={room.rinse.progress === 1} locked={room.active}
          error={room.collection.error} save={room.save} remove={room.collection.remove} compare={room.collection.compare} restore={room.restore}/>
      </div>
    </main>
  </>
}
