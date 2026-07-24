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

interface SlotArea {
  x: number
  y: number
  width: number
  height: number
}

const FULL_AREA: SlotArea = { x: 0, y: 0, width: 1, height: 1 }

function createGridSlots(
  count: number,
  columns: number,
  area: SlotArea = FULL_AREA,
  startIndex = 1,
): LayoutSlot[] {
  const resolvedColumns = Math.max(1, Math.min(count, columns))
  const rows = Math.ceil(count / resolvedColumns)
  const slots: LayoutSlot[] = []

  for (let row = 0; row < rows; row += 1) {
    const rowStart = row * resolvedColumns
    const itemsInRow = Math.min(resolvedColumns, count - rowStart)
    const itemWidth = area.width / itemsInRow
    const itemHeight = area.height / rows

    for (let column = 0; column < itemsInRow; column += 1) {
      const index = rowStart + column
      slots.push(
        slot(
          `slot-${startIndex + index}`,
          area.x + column * itemWidth,
          area.y + row * itemHeight,
          itemWidth,
          itemHeight,
        ),
      )
    }
  }

  return slots
}

function gridTemplate(
  id: string,
  name: string,
  imageCount: number,
  columns: number,
): LayoutTemplate {
  return {
    id,
    name,
    imageCount,
    ratio: 'any',
    slots: createGridSlots(imageCount, columns),
  }
}

function featureTemplate(
  id: string,
  name: string,
  imageCount: number,
  direction: 'left' | 'top',
): LayoutTemplate {
  const remaining = imageCount - 1
  const columns = Math.max(1, Math.ceil(Math.sqrt(remaining)))

  if (direction === 'left') {
    return {
      id,
      name,
      imageCount,
      ratio: 'any',
      slots: [
        slot('slot-1', 0, 0, 0.56, 1),
        ...createGridSlots(
          remaining,
          Math.min(3, columns),
          { x: 0.56, y: 0, width: 0.44, height: 1 },
          2,
        ),
      ],
    }
  }

  return {
    id,
    name,
    imageCount,
    ratio: 'any',
    slots: [
      slot('slot-1', 0, 0, 1, 0.56),
      ...createGridSlots(
        remaining,
        Math.min(4, columns + 1),
        { x: 0, y: 0.56, width: 1, height: 0.44 },
        2,
      ),
    ],
  }
}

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
  { id: '21:9', label: '21:9', width: 21, height: 9 },
  { id: '9:21', label: '9:21', width: 9, height: 21 },
  { id: '297:210', label: 'A4 横', width: 297, height: 210 },
  { id: '210:297', label: 'A4 竖', width: 210, height: 297 },
]

const BASIC_TEMPLATES: readonly LayoutTemplate[] = [
  {
    id: 'single',
    name: '单图',
    imageCount: 1,
    ratio: 'any',
    slots: [slot('slot-1', 0, 0, 1, 1)],
  },
  gridTemplate('three-columns', '三列', 3, 3),
  gridTemplate('three-rows', '三行', 3, 1),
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
  gridTemplate('four-columns', '四列', 4, 4),
  gridTemplate('four-rows', '四行', 4, 1),
  featureTemplate('four-feature-top', '上一下三', 4, 'top'),
]

const GENERATED_TEMPLATES: readonly LayoutTemplate[] = Array.from(
  { length: 12 },
  (_, index) => index + 5,
).flatMap((imageCount) => {
  const compactColumns = Math.max(2, Math.floor(Math.sqrt(imageCount)))
  const wideColumns = Math.min(imageCount, compactColumns + 1)

  return [
    gridTemplate(
      `${imageCount}-grid-${compactColumns}`,
      `${imageCount}图均衡`,
      imageCount,
      compactColumns,
    ),
    gridTemplate(
      `${imageCount}-grid-${wideColumns}`,
      `${imageCount}图横向`,
      imageCount,
      wideColumns,
    ),
    featureTemplate(
      `${imageCount}-feature-left`,
      `${imageCount}图左侧主图`,
      imageCount,
      'left',
    ),
    featureTemplate(
      `${imageCount}-feature-top`,
      `${imageCount}图顶部主图`,
      imageCount,
      'top',
    ),
  ]
})

export const LAYOUT_TEMPLATES: readonly LayoutTemplate[] = [
  ...BASIC_TEMPLATES,
  ...GENERATED_TEMPLATES,
]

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
