import type {
  CanvasRatio,
  LayoutSlot,
  LayoutTemplate,
  PixelRect,
} from '@/types/editor'

const slot = (
  id: string,
  x: number,
  y: number,
  width: number,
  height: number,
): LayoutSlot => ({ id, x, y, width, height })

export const CANVAS_RATIOS: readonly CanvasRatio[] = [
  { id: '1:1', label: '1:1', width: 1, height: 1 },
  { id: '16:9', label: '16:9', width: 16, height: 9 },
  { id: '9:16', label: '9:16', width: 9, height: 16 },
  { id: '16:10', label: '16:10', width: 16, height: 10 },
  { id: '4:3', label: '4:3', width: 4, height: 3 },
  { id: '3:4', label: '3:4', width: 3, height: 4 },
]

export const LAYOUT_TEMPLATES: readonly LayoutTemplate[] = [
  {
    id: 'single',
    name: '单图',
    imageCount: 1,
    ratio: 'any',
    slots: [slot('slot-1', 0, 0, 1, 1)],
  },
  {
    id: 'two-columns',
    name: '左右双图',
    imageCount: 2,
    ratio: 'any',
    slots: [slot('slot-1', 0, 0, 0.5, 1), slot('slot-2', 0.5, 0, 0.5, 1)],
  },
  {
    id: 'two-rows',
    name: '上下双图',
    imageCount: 2,
    ratio: 'any',
    slots: [slot('slot-1', 0, 0, 1, 0.5), slot('slot-2', 0, 0.5, 1, 0.5)],
  },
  {
    id: 'three-feature-left',
    name: '左一右二',
    imageCount: 3,
    ratio: 'any',
    slots: [
      slot('slot-1', 0, 0, 0.64, 1),
      slot('slot-2', 0.64, 0, 0.36, 0.5),
      slot('slot-3', 0.64, 0.5, 0.36, 0.5),
    ],
  },
  {
    id: 'three-feature-top',
    name: '上一下二',
    imageCount: 3,
    ratio: 'any',
    slots: [
      slot('slot-1', 0, 0, 1, 0.62),
      slot('slot-2', 0, 0.62, 0.5, 0.38),
      slot('slot-3', 0.5, 0.62, 0.5, 0.38),
    ],
  },
  {
    id: 'four-grid',
    name: '四宫格',
    imageCount: 4,
    ratio: 'any',
    slots: [
      slot('slot-1', 0, 0, 0.5, 0.5),
      slot('slot-2', 0.5, 0, 0.5, 0.5),
      slot('slot-3', 0, 0.5, 0.5, 0.5),
      slot('slot-4', 0.5, 0.5, 0.5, 0.5),
    ],
  },
  {
    id: 'four-feature-left',
    name: '左一右三',
    imageCount: 4,
    ratio: 'any',
    slots: [
      slot('slot-1', 0, 0, 0.62, 1),
      slot('slot-2', 0.62, 0, 0.38, 1 / 3),
      slot('slot-3', 0.62, 1 / 3, 0.38, 1 / 3),
      slot('slot-4', 0.62, 2 / 3, 0.38, 1 / 3),
    ],
  },
]

const EDGE_EPSILON = 0.000_001

export function getTemplate(templateId: string): LayoutTemplate {
  return (
    LAYOUT_TEMPLATES.find((template) => template.id === templateId) ??
    LAYOUT_TEMPLATES[0]!
  )
}

export function getCanvasRatio(ratioId: string): CanvasRatio {
  return CANVAS_RATIOS.find((ratio) => ratio.id === ratioId) ?? CANVAS_RATIOS[0]!
}

export function getAspectRatio(ratioId: string): number {
  const ratio = getCanvasRatio(ratioId)
  return ratio.width / ratio.height
}

export function resolveSlotRect(
  target: LayoutSlot,
  canvasWidth: number,
  canvasHeight: number,
  gap: number,
): PixelRect {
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
