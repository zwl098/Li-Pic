import type { LayoutSlot } from '@/types/editor'

export interface LayoutDivider { axis: 'x' | 'y'; position: number; start: number; end: number; before: string[]; after: string[] }
const epsilon = .00001
export function findLayoutDividers(slots: LayoutSlot[]): LayoutDivider[] {
  const result: LayoutDivider[] = []
  for (const axis of ['x', 'y'] as const) {
    const size = axis === 'x' ? 'width' : 'height'
    const cross = axis === 'x' ? 'y' : 'x'
    const crossSize = axis === 'x' ? 'height' : 'width'
    const positions = [...new Set(slots.map((slot) => slot[axis] + slot[size]).filter((value) => value > epsilon && value < 1 - epsilon))]
    for (const position of positions) {
      const before = slots.filter((slot) => Math.abs(slot[axis] + slot[size] - position) < epsilon)
      const after = slots.filter((slot) => Math.abs(slot[axis] - position) < epsilon)
      const segments = before.flatMap((a) => after.flatMap((b) => {
        const start = Math.max(a[cross], b[cross]), end = Math.min(a[cross] + a[crossSize], b[cross] + b[crossSize])
        return end - start > epsilon ? [{ start, end }] : []
      })).sort((a, b) => a.start - b.start)
      const merged: { start: number; end: number }[] = []
      for (const segment of segments) {
        const last = merged[merged.length - 1]
        if (last && segment.start <= last.end + epsilon) last.end = Math.max(last.end, segment.end)
        else merged.push({ ...segment })
      }
      for (const segment of merged) result.push({ axis, position, ...segment,
        before: before.filter((slot) => slot[cross] < segment.end - epsilon && slot[cross] + slot[crossSize] > segment.start + epsilon).map((slot) => slot.id),
        after: after.filter((slot) => slot[cross] < segment.end - epsilon && slot[cross] + slot[crossSize] > segment.start + epsilon).map((slot) => slot.id) })
    }
  }
  return result
}

export function moveLayoutDivider(slots: LayoutSlot[], divider: LayoutDivider, delta: number): LayoutSlot[] {
  const { axis, position } = divider
  const size = axis === 'x' ? 'width' : 'height'
  const before = new Set(divider.before), after = new Set(divider.after)
  const lower = Math.max(...slots.filter((slot) => before.has(slot.id)).map((slot) => slot[axis] + .04))
  const upper = Math.min(...slots.filter((slot) => after.has(slot.id)).map((slot) => slot[axis] + slot[size] - .04))
  const next = Math.min(upper, Math.max(lower, position + delta))
  return slots.map((slot) => before.has(slot.id) ? { ...slot, [size]: next - slot[axis] }
    : after.has(slot.id) ? { ...slot, [axis]: next, [size]: slot[axis] + slot[size] - next } : { ...slot })
}
