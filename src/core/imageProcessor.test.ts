import { describe, expect, it } from 'vitest'

import {
  calculateCoverPlacement,
  constrainImageTransform,
} from '@/core/imageProcessor'

describe('图片 cover 计算', () => {
  it('横图在方形槽位中按高度覆盖并居中裁剪', () => {
    expect(
      calculateCoverPlacement(
        400,
        200,
        { x: 0, y: 0, width: 100, height: 100 },
      ),
    ).toEqual({
      x: -50,
      y: 0,
      width: 200,
      height: 100,
      scale: 0.5,
    })
  })

  it('竖图在横向槽位中按宽度覆盖', () => {
    expect(
      calculateCoverPlacement(
        200,
        400,
        { x: 10, y: 20, width: 100, height: 50 },
      ),
    ).toEqual({
      x: 10,
      y: -55,
      width: 100,
      height: 200,
      scale: 0.5,
    })
  })

  it('将缩放和平移应用于已覆盖图片', () => {
    expect(
      calculateCoverPlacement(
        100,
        100,
        { x: 0, y: 0, width: 100, height: 100 },
        2,
        0.1,
        -0.1,
      ),
    ).toEqual({
      x: -40,
      y: -60,
      width: 200,
      height: 200,
      scale: 2,
    })
  })

  it('限制平移范围，避免槽位露出空白', () => {
    expect(
      constrainImageTransform(
        400,
        200,
        { x: 0, y: 0, width: 100, height: 100 },
        { scale: 1, offsetX: 2, offsetY: -2 },
      ),
    ).toEqual({
      scale: 1,
      offsetX: 0.5,
      offsetY: 0,
    })
  })
})
