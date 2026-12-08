import { describe, expect, it } from 'vitest'

import {
  LAYOUT_TEMPLATES,
  createCustomRatioId,
  getAspectRatio,
  getCanvasRatio,
  getGridPlacement,
  resolveCanvasSlotRect,
  resolveSlotRect,
  validateTemplate,
} from '@/core/layout'
import { PRESET_LAYOUT_GROUPS } from '@/core/presetLayouts'

describe('布局计算', () => {
  it('只在相邻槽位之间应用间距', () => {
    const template = LAYOUT_TEMPLATES.find((item) => item.id === 'two-columns')!
    const left = resolveSlotRect(template.slots[0]!, 100, 80, 10)
    const right = resolveSlotRect(template.slots[1]!, 100, 80, 10)

    expect(left).toEqual({ x: 0, y: 0, width: 45, height: 80 })
    expect(right).toEqual({ x: 55, y: 0, width: 45, height: 80 })
  })

  it('不会给单槽模板增加外边距', () => {
    const template = LAYOUT_TEMPLATES[0]!

    expect(resolveSlotRect(template.slots[0]!, 320, 180, 20)).toEqual({
      x: 0,
      y: 0,
      width: 320,
      height: 180,
    })
  })

  it('先应用不对称外边距，再计算相邻槽位的间距', () => {
    const { slots } = LAYOUT_TEMPLATES.find((item) => item.id === 'two-columns')!
    const settings = {
      ratioId: '1:1', gap: 10, radius: 8, backgroundColor: '#fff',
      borders: [10, 20, 30, 40] as [number, number, number, number],
      backgroundImage: null,
      watermark: { enabled: false, text: '', fontSize: 20, opacity: 0.15, angle: -30, density: 'medium' as const },
    }
    expect(resolveCanvasSlotRect(slots[0]!, 600, 600, settings)).toEqual({
      x: 40, y: 10, width: 265, height: 560,
    })
    expect(resolveCanvasSlotRect(slots[1]!, 600, 600, settings)).toEqual({
      x: 315, y: 10, width: 265, height: 560,
    })
  })

  it('内置模板均符合归一化坐标约束', () => {
    expect(LAYOUT_TEMPLATES.every(validateTemplate)).toBe(true)
  })

  it('覆盖 1 到 16 张图片且模板 ID 唯一', () => {
    const counts = new Set(LAYOUT_TEMPLATES.map((template) => template.imageCount))
    const ids = LAYOUT_TEMPLATES.map((template) => template.id)

    expect([...counts].sort((left, right) => left - right)).toEqual(
      Array.from({ length: 16 }, (_, index) => index + 1),
    )
    expect(new Set(ids).size).toBe(ids.length)
    expect(PRESET_LAYOUT_GROUPS.map(({ templates }) => templates.length)).toEqual(
      [1, 2, 8, 11, 13, 12, 16, 12, 15, 9, 6, 6, 8, 7, 8, 1],
    )
  })

  it('预设的跨格单元格覆盖整个网格且互不重叠', () => {
    for (const preset of LAYOUT_TEMPLATES) {
      const occupied: string[] = []
      for (const slot of preset.slots) {
        const { row, column, rowSpan, columnSpan } = getGridPlacement(slot, preset.grid)
        for (let y = row; y < row + rowSpan; y++) {
          for (let x = column; x < column + columnSpan; x++) {
            occupied.push(`${y},${x}`)
          }
        }
      }
      expect(occupied.length, preset.id).toBe(preset.grid.rows * preset.grid.columns)
      expect(new Set(occupied).size, preset.id).toBe(occupied.length)
    }
  })

  it('为 3 图组的左侧主图保留跨列和跨行的间距', () => {
    const { slots, grid } = LAYOUT_TEMPLATES.find(({ id }) => id === 'three-feature-wide-left')!
    const rects = slots.map((slot) => resolveSlotRect(slot, 320, 320, 20, grid))

    expect(rects).toEqual([
      { x: 0, y: 0, width: 620 / 3, height: 320 },
      { x: 680 / 3, y: 0, width: 280 / 3, height: 280 / 3 },
      { x: 680 / 3, y: 340 / 3, width: 280 / 3, height: 620 / 3 },
    ])
  })

  it('支持创建和解析自定义画布比例', () => {
    const ratioId = createCustomRatioId(1920, 1080)

    expect(ratioId).toBe('custom:1920:1080')
    expect(getCanvasRatio(ratioId)).toMatchObject({
      width: 1920,
      height: 1080,
    })
    expect(getAspectRatio(ratioId)).toBeCloseTo(16 / 9)
  })
})
