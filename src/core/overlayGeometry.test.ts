import { describe, expect, it } from 'vitest'
import { arrowEndpoints, moveArrowEndpoint, resizeOverlay, rotatePoint } from '@/core/overlayGeometry'

describe('旋转标注的拖拽几何', () => {
  const canvas = { width: 1000, height: 600 }
  const rect = { x: .2, y: .2, width: .4, height: .3 }
  it('八向缩放保持对边位置，支持独立改变宽高', () => {
    const next = resizeOverlay(rect, 0, 'e', { x: 100, y: 80 }, canvas)
    expect(next).toEqual({ ...rect, width: .5 })
    const west = resizeOverlay(rect, 0, 'w', { x: -100, y: 0 }, canvas)
    expect(west.x + west.width).toBeCloseTo(rect.x + rect.width)
  })
  it('旋转90度时，屏幕向下拖动右边只增加局部宽度', () => {
    const next = resizeOverlay(rect, 90, 'e', { x: 0, y: 100 }, canvas)
    expect(next.width).toBeCloseTo(.5)
    expect(next.height).toBeCloseTo(.3)
    const before = arrowEndpoints(rect, 90, canvas)[0]
    const after = arrowEndpoints(next, 90, canvas)[0]
    expect(after.x).toBeCloseTo(before.x)
    expect(after.y).toBeCloseTo(before.y)
  })
  it('非正方形画布拖动箭头端点，另一端保持固定', () => {
    const [start] = arrowEndpoints(rect, 37, canvas)
    const end = { x: 820, y: 460 }
    const next = moveArrowEndpoint(rect, start, end, 'end', canvas)
    const result = arrowEndpoints(next, next.rotate, canvas)
    expect(result[0].x).toBeCloseTo(start.x)
    expect(result[0].y).toBeCloseTo(start.y)
    expect(result[1].x).toBeCloseTo(end.x)
    expect(result[1].y).toBeCloseTo(end.y)
    expect(rotatePoint({ x: 10, y: 0 }, 90).y).toBeCloseTo(10)
  })
})
