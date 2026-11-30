export type MaterialId = 'fern' | 'ginkgo' | 'lace' | 'glass' | 'sprig' | 'gauze'
export type PaperFormat = 'portrait' | 'landscape'

export interface PlacedObject {
  id: string
  material: MaterialId
  x: number
  y: number
  angle: number
  scale: number
  transmission: number
}

export interface Plate {
  format: PaperFormat
  objects: PlacedObject[]
}

export interface ExposureRecipe {
  plate: Plate
  seconds: number
  intensity: number
}

export interface ExposedSheet extends ExposureRecipe {
  dose: Float32Array
  width: number
  height: number
}

export interface PrintRecord {
  id: string
  title: string
  date: string
  image: string
  recipe: ExposureRecipe
}
