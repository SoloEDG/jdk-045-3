import { useEffect, useState } from 'react'
import type { ExposedSheet, ExposureRecipe, MaterialId, PaperFormat, PlacedObject } from '../shared/document'
import { placeObject, startingPlate } from '../features/layout'
import { illuminate, useExposure } from '../features/exposure'
import { printImage, useRinse } from '../features/rinse'
import { useCollection } from '../features/collection'
import { useCoating } from '../features/coating'

export function useDarkroom() {
  const [plate, setPlate] = useState(startingPlate)
  const [selected, select] = useState<string | null>(null)
  const [seconds, setSeconds] = useState(12)
  const [intensity, setIntensity] = useState(0.8)
  const [sheet, setSheet] = useState<ExposedSheet | null>(null)
  const [showPrint, setShowPrint] = useState(false)
  const [view, setView] = useState<'layout' | 'coating' | 'print'>('layout')
  const [selectedStroke, selectStroke] = useState<number | null>(null)
  const [conflictHighlight, setConflictHighlight] = useState<'miss' | 'drylap' | 'surplus' | null>(null)
  const exposure = useExposure()
  const rinse = useRinse()
  const collection = useCollection()
  const coating = useCoating(plate)
  const locked = exposure.timer.phase === 'running' || rinse.running
  const active = locked || exposure.timer.phase === 'paused'

  useEffect(() => {
    if (exposure.timer.phase !== 'complete') return
    setSheet(illuminate({ plate, seconds: exposure.timer.target, intensity }))
    setShowPrint(true)
  }, [exposure.timer.phase, exposure.timer.target])

  function add(material: MaterialId) {
    const offset = (plate.objects.length % 5) * 0.055
    const item = placeObject(material, 0.46 + offset, 0.45 + offset)
    setPlate(current => ({ ...current, objects: [...current.objects, item] }))
    select(item.id)
    setShowPrint(false)
    setView('layout')
  }

  function edit(id: string, patch: Partial<PlacedObject>) {
    setPlate(current => ({ ...current, objects: current.objects.map(item => item.id === id ? { ...item, ...patch } : item) }))
  }

  function reorder(id: string, front: boolean) {
    setPlate(current => {
      const item = current.objects.find(object => object.id === id)
      if (!item) return current
      const rest = current.objects.filter(object => object.id !== id)
      return { ...current, objects: front ? [...rest, item] : [item, ...rest] }
    })
  }

  function restore(recipe: ExposureRecipe) {
    exposure.reset()
    rinse.reset()
    setSheet(null)
    setPlate(recipe.plate)
    setSeconds(recipe.seconds)
    setIntensity(recipe.intensity)
    select(null)
    setShowPrint(false)
    setView('layout')
  }

  return {
    plate, selected, select, add, edit, reorder,
    remove: (id: string) => {
      setPlate(current => ({ ...current, objects: current.objects.filter(item => item.id !== id) }))
      select(null)
    },
    format: (format: PaperFormat) => setPlate(current => ({ ...current, format })),
    restore, sheet, showPrint,
    setShowPrint: (on: boolean) => {
      setShowPrint(on)
      if (on) setView('print')
    },
    view, setView,
    selectedStroke, selectStroke, conflictHighlight, setConflictHighlight,
    coating,
    seconds, setSeconds, intensity, setIntensity, locked, active, exposure, rinse, collection,
    expose: () => {
      if (!coating.confirmed) return false
      setSheet(null)
      setShowPrint(false)
      setView('print')
      rinse.reset()
      exposure.start(seconds)
      return true
    },
    save: (title: string) => {
      if (!sheet || rinse.progress < 1) return false
      const { plate, seconds, intensity } = sheet
      return collection.save({ plate, seconds, intensity }, printImage(sheet), title)
    },
  }
}
