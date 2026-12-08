import type { LayoutTemplate } from '@/types/editor'

export interface GridCell {
  row: number
  column: number
  rowSpan: number
  columnSpan: number
}

export interface CustomLayout {
  version: 1
  rows: number
  columns: number
  cells: GridCell[]
}

export const MAX_GRID_SIZE = 16

export function isGridSize(value: unknown): value is number {
  return typeof value === 'number' && Number.isInteger(value) && value >= 1 && value <= MAX_GRID_SIZE
}

export function cellsOverlap(a: GridCell, b: GridCell): boolean {
  return a.row < b.row + b.rowSpan && b.row < a.row + a.rowSpan &&
    a.column < b.column + b.columnSpan && b.column < a.column + a.columnSpan
}

export function fitsGrid(layout: CustomLayout, cell: GridCell, ignoring = -1): boolean {
  return cell.row >= 0 && cell.column >= 0 &&
    cell.rowSpan >= 1 && cell.columnSpan >= 1 &&
    cell.row + cell.rowSpan <= layout.rows && cell.column + cell.columnSpan <= layout.columns &&
    !layout.cells.some((other, index) => index !== ignoring && cellsOverlap(other, cell))
}

export function createLayout(rows = 6, columns = 6): CustomLayout {
  return { version: 1, rows, columns, cells: [] }
}

export function fillEmptyCells(layout: CustomLayout): GridCell[] {
  const filled = [...layout.cells]
  for (let row = 0; row < layout.rows; row++) {
    for (let column = 0; column < layout.columns; column++) {
      const cell = { row, column, rowSpan: 1, columnSpan: 1 }
      if (!layout.cells.some((other) => cellsOverlap(cell, other))) filled.push(cell)
    }
  }
  return filled
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return Boolean(value && typeof value === 'object' && !Array.isArray(value))
}

function isGridCell(value: unknown): value is GridCell {
  return isRecord(value) && [value.row, value.column, value.rowSpan, value.columnSpan]
    .every((part) => typeof part === 'number' && Number.isInteger(part))
}

export function parseCustomLayout(json: string): CustomLayout {
  let data: unknown
  try {
    data = JSON.parse(json)
  } catch {
    throw new Error('布局文件不是有效的 JSON')
  }
  if (isRecord(data) && Array.isArray(data.gr) && Array.isArray(data.c)) {
    data = { version: data.version, rows: data.gr[0], columns: data.gr[1], cells: data.c.map((cell: unknown) => {
      if (!isRecord(cell) || !Array.isArray(cell.s) || typeof cell.r !== 'number' || typeof cell.c !== 'number') return null
      return { row: cell.r - 1, column: cell.c - 1, rowSpan: cell.s[0], columnSpan: cell.s[1] }
    }) }
  }
  if (!isRecord(data) || data.version !== 1 || !isGridSize(data.rows) ||
    !isGridSize(data.columns) || !Array.isArray(data.cells) || data.cells.length > data.rows * data.columns) {
    throw new Error('布局应包含有效的行数、列数和单元格')
  }

  const layout = createLayout(data.rows, data.columns)
  for (const cell of data.cells) {
    if (!isGridCell(cell) || !fitsGrid(layout, cell)) {
      throw new Error('单元格超出网格或与其他单元格重叠')
    }
    const { row, column, rowSpan, columnSpan } = cell
    layout.cells.push({ row, column, rowSpan, columnSpan })
  }
  return layout
}

export function toHaopinLayout(layout: CustomLayout) {
  return { version: 1, g: layout.cells.length, gr: [layout.rows, layout.columns],
    c: layout.cells.map((cell) => ({ r: cell.row + 1, c: cell.column + 1, s: [cell.rowSpan, cell.columnSpan] })) }
}

export function toCustomTemplate(layout: CustomLayout): LayoutTemplate {
  const ordered = [...layout.cells].sort((a, b) => a.row - b.row || a.column - b.column)
  return {
    id: 'custom',
    name: '自定义布局',
    imageCount: ordered.length,
    ratio: 'any',
    slots: ordered.map(({ row, column, rowSpan, columnSpan }) => ({
      id: `custom-${row}-${column}`,
      x: column / layout.columns,
      y: row / layout.rows,
      width: columnSpan / layout.columns,
      height: rowSpan / layout.rows,
    })),
  }
}
