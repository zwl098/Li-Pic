import { describe, expect, it } from 'vitest'

import {
  LAYOUT_TEMPLATES,
  createCustomRatioId,
  getAspectRatio,
  getCanvasRatio,
  resolveSlotRect,
  validateTemplate,
} from '@/core/layout'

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
