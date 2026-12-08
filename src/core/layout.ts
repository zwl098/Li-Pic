import { PRESET_LAYOUT_GROUPS } from '@/core/presetLayouts'
import type {
  CanvasRatio,
  CanvasSettings,
  GridDimensions,
  LayoutSlot,
  LayoutTemplate,
  PixelRect,
} from '@/types/editor'

export const CANVAS_RATIOS: readonly CanvasRatio[] = [
  { id: '1:1', label: '1:1', width: 1, height: 1 },
  { id: '16:9', label: '16:9', width: 16, height: 9 },
  { id: '9:16', label: '9:16', width: 9, height: 16 },
  { id: '16:10', label: '16:10', width: 16, height: 10 },
  { id: '4:3', label: '4:3', width: 4, height: 3 },
  { id: '3:4', label: '3:4', width: 3, height: 4 },
  { id: '3:2', label: '3:2', width: 3, height: 2 },
  { id: '2:3', label: '2:3', width: 2, height: 3 },
  { id: '5:4', label: '5:4', width: 5, height: 4 },
  { id: '4:5', label: '4:5', width: 4, height: 5 },
  { id: '5:7', label: '5:7', width: 5, height: 7 },
  { id: '7:5', label: '7:5', width: 7, height: 5 },
  { id: '21:9', label: '21:9', width: 21, height: 9 },
  { id: '9:21', label: '9:21', width: 9, height: 21 },
  { id: '297:210', label: 'A4 横', width: 297, height: 210 },
  { id: '210:297', label: 'A4 竖', width: 210, height: 297 },
]

export const LAYOUT_TEMPLATES = PRESET_LAYOUT_GROUPS.flatMap(({ templates }) => templates)

const EDGE_EPSILON = 0.000_001

export function getTemplate(templateId: string): LayoutTemplate {
  return (
    LAYOUT_TEMPLATES.find((template) => template.id === templateId) ??
    LAYOUT_TEMPLATES[0]!
  )
}

export function getCanvasRatio(ratioId: string): CanvasRatio {
  if (ratioId.startsWith('custom:')) {
    const [, widthValue, heightValue] = ratioId.split(':')
    const width = Number(widthValue)
    const height = Number(heightValue)
    if (Number.isFinite(width) && Number.isFinite(height) && width > 0 && height > 0) {
      return {
        id: ratioId,
        label: `${width}:${height}`,
        width,
        height,
      }
    }
  }
  return CANVAS_RATIOS.find((ratio) => ratio.id === ratioId) ?? CANVAS_RATIOS[0]!
}

export function createCustomRatioId(width: number, height: number): string {
  const safeWidth = Number.isFinite(width) ? width : 1
  const safeHeight = Number.isFinite(height) ? height : 1
  const resolvedWidth = Math.min(10_000, Math.max(1, Math.round(safeWidth)))
  const resolvedHeight = Math.min(10_000, Math.max(1, Math.round(safeHeight)))
  return `custom:${resolvedWidth}:${resolvedHeight}`
}

export function getAspectRatio(ratioId: string): number {
  const ratio = getCanvasRatio(ratioId)
  return ratio.width / ratio.height
}

export function getGridPlacement(slot: LayoutSlot, grid: GridDimensions) {
  return {
    row: Math.round(slot.y * grid.rows),
    column: Math.round(slot.x * grid.columns),
    rowSpan: Math.round(slot.height * grid.rows),
    columnSpan: Math.round(slot.width * grid.columns),
  }
}

export function resolveSlotRect(
  target: LayoutSlot,
  canvasWidth: number,
  canvasHeight: number,
  gap: number,
  grid?: GridDimensions,
): PixelRect {
  if (grid) {
    const { row, column, rowSpan, columnSpan } = getGridPlacement(target, grid)
    const columnGap = Math.min(Math.max(0, gap), canvasWidth / grid.columns)
    const rowGap = Math.min(Math.max(0, gap), canvasHeight / grid.rows)
    const columnWidth = (canvasWidth - columnGap * (grid.columns - 1)) / grid.columns
    const rowHeight = (canvasHeight - rowGap * (grid.rows - 1)) / grid.rows
    return {
      x: column * (columnWidth + columnGap),
      y: row * (rowHeight + rowGap),
      width: columnSpan * columnWidth + (columnSpan - 1) * columnGap,
      height: rowSpan * rowHeight + (rowSpan - 1) * rowGap,
    }
  }

  const halfGap = Math.max(0, gap) / 2
  const insetLeft = target.x > EDGE_EPSILON ? halfGap : 0
  const insetTop = target.y > EDGE_EPSILON ? halfGap : 0
  const insetRight = target.x + target.width < 1 - EDGE_EPSILON ? halfGap : 0
  const insetBottom = target.y + target.height < 1 - EDGE_EPSILON ? halfGap : 0

  return {
    x: target.x * canvasWidth + insetLeft,
    y: target.y * canvasHeight + insetTop,
    width: Math.max(0, target.width * canvasWidth - insetLeft - insetRight),
    height: Math.max(0, target.height * canvasHeight - insetTop - insetBottom),
  }
}

export function resolveCanvasSlotRect(
  target: LayoutSlot,
  width: number,
  height: number,
  settings: CanvasSettings,
  grid?: GridDimensions,
): PixelRect {
  const scale = Math.min(width, height) / 600
  const [top, right, bottom, left] = settings.borders
  const horizontalScale = Math.min(scale, Math.max(0, width - 1) / (left + right || 1))
  const verticalScale = Math.min(scale, Math.max(0, height - 1) / (top + bottom || 1))
  const rect = resolveSlotRect(
    target,
    width - (left + right) * horizontalScale,
    height - (top + bottom) * verticalScale,
    settings.gap * scale,
    grid,
  )
  return { ...rect, x: rect.x + left * horizontalScale, y: rect.y + top * verticalScale }
}

export function validateTemplate(template: LayoutTemplate): boolean {
  return (
    template.slots.length === template.imageCount &&
    template.slots.every(
      ({ x, y, width, height }) =>
        x >= 0 &&
        y >= 0 &&
        width > 0 &&
        height > 0 &&
        x + width <= 1 + EDGE_EPSILON &&
        y + height <= 1 + EDGE_EPSILON,
    )
  )
}
