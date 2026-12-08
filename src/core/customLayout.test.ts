import { describe, expect, it } from 'vitest'

import { fillEmptyCells, parseCustomLayout, toCustomTemplate, toHaopinLayout } from '@/core/customLayout'

describe('自定义网格', () => {
  const top = { row: 0, column: 0, rowSpan: 1, columnSpan: 3 }
  const bottomRight = { row: 1, column: 2, rowSpan: 1, columnSpan: 1 }
  const layout = { version: 1 as const, rows: 2, columns: 3, cells: [bottomRight, top] }

  it('导入导出所用的 JSON，并按画布顺序生成槽位', () => {
    const restored = parseCustomLayout(JSON.stringify(layout))
    expect(restored).toEqual(layout)
    expect(toCustomTemplate(restored).slots).toMatchObject([
      { x: 0, y: 0, width: 1, height: 0.5 },
      { x: 2 / 3, y: 0.5, width: 1 / 3, height: 0.5 },
    ])
  })

  it('填补所有空位并保留现有跨列单元格', () => {
    expect(fillEmptyCells(layout)).toEqual([
      bottomRight,
      top,
      { row: 1, column: 0, rowSpan: 1, columnSpan: 1 },
      { row: 1, column: 1, rowSpan: 1, columnSpan: 1 },
    ])
  })

  it('兼容好拼的一起始坐标和跨度数组，往返保留布局', () => {
    expect(toHaopinLayout(layout)).toMatchObject({ gr: [2, 3] })
    expect(toHaopinLayout(layout).c[0]).toEqual({ r: 2, c: 3, s: [1, 1] })
    expect(parseCustomLayout(JSON.stringify(toHaopinLayout(layout)))).toEqual(layout)
    expect(() => parseCustomLayout(JSON.stringify({ version: 1, gr: [2, 2], c: [{ r: 0, c: 1, s: [1, 1] }] }))).toThrow()
  })

  it('拒绝重叠或越界的文件', () => {
    expect(() => parseCustomLayout(JSON.stringify({
      ...layout, cells: [top, { ...bottomRight, row: 0 }],
    }))).toThrow('重叠')
    expect(() => parseCustomLayout(JSON.stringify({
      ...layout, cells: [{ ...top, row: 2 }],
    }))).toThrow('超出网格')
  })
})
