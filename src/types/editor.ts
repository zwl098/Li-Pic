export interface NormalizedRect {
  x: number
  y: number
  width: number
  height: number
}

export interface PixelRect {
  x: number
  y: number
  width: number
  height: number
}

export interface LayoutSlot extends NormalizedRect {
  id: string
}

export interface GridDimensions {
  rows: number
  columns: number
}

export interface LayoutTemplate {
  id: string
  name: string
  imageCount: number
  ratio: string
  slots: LayoutSlot[]
  grid?: GridDimensions
}

export interface CanvasRatio {
  id: string
  label: string
  width: number
  height: number
}

export type CanvasBorders = [top: number, right: number, bottom: number, left: number]

export interface WatermarkSettings {
  enabled: boolean
  text: string
  fontSize: number
  opacity: number
  angle: number
  density: 'sparse' | 'medium' | 'dense'
}

export interface CanvasSettings {
  ratioId: string
  gap: number
  radius: number
  backgroundColor: string
  borders: CanvasBorders
  backgroundImage: ImageAsset | null
  watermark: WatermarkSettings
}

export interface ImageAsset {
  id: string
  name: string
  url: string
  width: number
  height: number
  mimeType: string
}

interface BaseLayer {
  id: string
  x: number
  y: number
  width: number
  height: number
  rotate: number
  visible: boolean
}

export interface ImageLayer extends BaseLayer {
  type: 'image'
  assetId: string
  slotId: string
  scale: number
  offsetX: number
  offsetY: number
}

export interface TextLayer extends BaseLayer {
  type: 'text'
  text: string
  fontSize: number
  color: string
  fontFamily: string
  fontWeight: 400 | 500 | 600 | 700
  textAlign: 'left' | 'center' | 'right'
}

export interface ShapeLayer extends BaseLayer {
  type: 'shape'
  shape: 'rectangle' | 'circle' | 'arrow'
  fill: string
  fillEnabled: boolean
  stroke: string
  strokeWidth: number
  strokeStyle: 'solid' | 'dashed'
  opacity: number
}

export type Layer = ImageLayer | TextLayer | ShapeLayer

export interface EditorSnapshot {
  templateId: string
  assets: ImageAsset[]
  layers: Layer[]
  canvas: CanvasSettings
  selectedLayerId: string | null
}

export interface RenderScene {
  template: LayoutTemplate
  assets: ImageAsset[]
  layers: Layer[]
  canvas: CanvasSettings
}

export type ExportFormat = 'image/png' | 'image/jpeg'
