import type { NormalizedRect } from '@/types/editor'

export interface Point { x: number; y: number }
export type ResizeHandle = 'nw' | 'n' | 'ne' | 'e' | 'se' | 's' | 'sw' | 'w'

export function rotatePoint(point: Point, angle: number): Point {
  const radians = angle * Math.PI / 180
  return { x: point.x * Math.cos(radians) - point.y * Math.sin(radians), y: point.x * Math.sin(radians) + point.y * Math.cos(radians) }
}

// Work in pixels so rotation and arrow angles remain correct on non-square canvases.
export function resizeOverlay(rect: NormalizedRect, rotate: number, handle: ResizeHandle,
  delta: Point, canvas: { width: number; height: number }): NormalizedRect {
  const local = rotatePoint(delta, -rotate)
  const width = rect.width * canvas.width
  const height = rect.height * canvas.height
  const west = handle.includes('w'), east = handle.includes('e')
  const north = handle.includes('n'), south = handle.includes('s')
  const nextWidth = west || east ? Math.max(12, width + (west ? -local.x : local.x)) : width
  const nextHeight = north || south ? Math.max(12, height + (north ? -local.y : local.y)) : height
  const shift = rotatePoint({ x: (nextWidth - width) * (west ? -0.5 : east ? 0.5 : 0),
    y: (nextHeight - height) * (north ? -0.5 : south ? 0.5 : 0) }, rotate)
  return { x: rect.x + (width / 2 + shift.x - nextWidth / 2) / canvas.width,
    y: rect.y + (height / 2 + shift.y - nextHeight / 2) / canvas.height,
    width: nextWidth / canvas.width, height: nextHeight / canvas.height }
}

export function arrowEndpoints(rect: NormalizedRect, rotate: number, canvas: { width: number; height: number }): [Point, Point] {
  const center = { x: (rect.x + rect.width / 2) * canvas.width, y: (rect.y + rect.height / 2) * canvas.height }
  const vector = rotatePoint({ x: rect.width * canvas.width / 2, y: 0 }, rotate)
  return [{ x: center.x - vector.x, y: center.y - vector.y }, { x: center.x + vector.x, y: center.y + vector.y }]
}

export function moveArrowEndpoint(rect: NormalizedRect, fixed: Point, moving: Point, end: 'start' | 'end',
  canvas: { width: number; height: number }): NormalizedRect & { rotate: number } {
  const start = end === 'start' ? moving : fixed
  const finish = end === 'end' ? moving : fixed
  const width = Math.max(12, Math.hypot(finish.x - start.x, finish.y - start.y)) / canvas.width
  return { x: (start.x + finish.x) / 2 / canvas.width - width / 2,
    y: (start.y + finish.y) / 2 / canvas.height - rect.height / 2,
    width, height: rect.height, rotate: Math.atan2(finish.y - start.y, finish.x - start.x) * 180 / Math.PI }
}
