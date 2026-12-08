import { describe, expect, it } from 'vitest'
import { findLayoutDividers, moveLayoutDivider } from '@/core/layoutDivider'

describe('布局分割线', () => {
  const slots = [
    { id: 'a', x: 0, y: 0, width: 1, height: .5 },
    { id: 'b', x: 0, y: .5, width: .5, height: .5 },
    { id: 'c', x: .5, y: .5, width: .5, height: .5 },
  ]
  it('识别T字布局的共享边及局部边', () => {
    const dividers = findLayoutDividers(slots)
    expect(dividers).toHaveLength(2)
    expect(dividers.find((item) => item.axis === 'y')).toMatchObject({ start: 0, end: 1, before: ['a'], after: ['b', 'c'] })
    expect(dividers.find((item) => item.axis === 'x')).toMatchObject({ start: .5, end: 1 })
  })
  it('移动共享边无空隙重叠，并限制最小尺寸', () => {
    const divider = findLayoutDividers(slots).find((item) => item.axis === 'y')!
    const next = moveLayoutDivider(slots, divider, .2)
    expect(next[0]!.height).toBeCloseTo(.7)
    expect(next[1]!.y).toBeCloseTo(.7)
    expect(next[2]!.height).toBeCloseTo(.3)
    const limit = moveLayoutDivider(slots, divider, 5)
    expect(limit[1]!.height).toBeCloseTo(.04)
    expect(slots[0]!.height).toBe(.5)
  })
})
