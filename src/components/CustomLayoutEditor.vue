<script setup lang="ts">
import { computed, ref } from 'vue'
import { Download, Eraser, Grid2X2, Plus, RotateCcw, Upload } from '@lucide/vue'
import { toast } from 'vue-sonner'

import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import { createLayout, fillEmptyCells, fitsGrid, isGridSize, MAX_GRID_SIZE, parseCustomLayout, toHaopinLayout } from '@/core/customLayout'
import type { CustomLayout, GridCell } from '@/core/customLayout'
import { downloadBlob } from '@/core/export'
import { useEditorStore } from '@/store/editor'

const emit = defineEmits<{ apply: [] }>()
const editor = useEditorStore()
const original = editor.customLayout
const layout = ref<CustomLayout>(original ? {
  ...original,
  cells: original.cells.map((cell) => ({ ...cell })),
} : createLayout())
const rows = ref<number | ''>(layout.value.rows)
const columns = ref<number | ''>(layout.value.columns)
const grid = ref<HTMLElement>()
const fileInput = ref<HTMLInputElement>()
const selection = ref<number | null>(null)
const clearOpen = ref(false)
const error = ref('')
const jsonFormat = ref<'li-pic' | 'haopin'>('li-pic')
let resize: { pointerId: number; index: number } | undefined

const emptyCells = computed(() => {
  const occupied = Array.from({ length: layout.value.rows }, () => new Set<number>())
  for (const cell of layout.value.cells) {
    for (let row = cell.row; row < cell.row + cell.rowSpan; row++) {
      for (let column = cell.column; column < cell.column + cell.columnSpan; column++) {
        occupied[row]!.add(column)
      }
    }
  }
  return occupied.flatMap((used, row) =>
    Array.from({ length: layout.value.columns }, (_, column) => column)
      .filter((column) => !used.has(column))
      .map((column) => ({ row, column, rowSpan: 1, columnSpan: 1 })),
  )
})
const selectedCell = computed(() => selection.value === null ? undefined : layout.value.cells[selection.value])
const json = computed(() => JSON.stringify(jsonFormat.value === 'haopin' ? toHaopinLayout(layout.value) : layout.value, null, 2))

function geometry(cell: GridCell) {
  return {
    gridRow: (cell.row + 1) + ' / span ' + cell.rowSpan,
    gridColumn: (cell.column + 1) + ' / span ' + cell.columnSpan,
  }
}

function loadLayout(next: CustomLayout): void {
  layout.value = next
  rows.value = next.rows
  columns.value = next.columns
  selection.value = null
  error.value = ''
}

function initializeGrid(): void {
  if (!isGridSize(rows.value) || !isGridSize(columns.value)) {
    error.value = '行数和列数须为 1–' + MAX_GRID_SIZE + ' 的整数'
    return
  }
  loadLayout(createLayout(rows.value, columns.value))
}

function addCell(cell = emptyCells.value[0]): void {
  if (!cell) return
  layout.value.cells.push(cell)
  selection.value = layout.value.cells.length - 1
}

function removeSelected(): void {
  if (selection.value === null) return
  layout.value.cells.splice(selection.value, 1)
  selection.value = null
}

function fillGrid(): void {
  layout.value.cells = fillEmptyCells(layout.value)
}

function resizeCell(index: number, rowSpan: number, columnSpan: number): void {
  const cell = layout.value.cells[index]
  if (!cell || !isGridSize(rowSpan) || !isGridSize(columnSpan)) return
  const next = { ...cell, rowSpan, columnSpan }
  if (fitsGrid(layout.value, next, index)) layout.value.cells[index] = next
}

function startResize(event: PointerEvent, index: number): void {
  selection.value = index
  resize = { pointerId: event.pointerId, index }
  const handle = event.currentTarget as HTMLElement
  handle.setPointerCapture(event.pointerId)
}

function dragResize(event: PointerEvent): void {
  if (!grid.value || !resize || resize.pointerId !== event.pointerId) return
  const bounds = grid.value.getBoundingClientRect()
  const cell = layout.value.cells[resize.index]
  if (!cell || !bounds.width || !bounds.height) return
  const row = Math.min(layout.value.rows, Math.max(cell.row + 1,
    Math.floor((event.clientY - bounds.top) / bounds.height * layout.value.rows) + 1))
  const column = Math.min(layout.value.columns, Math.max(cell.column + 1,
    Math.floor((event.clientX - bounds.left) / bounds.width * layout.value.columns) + 1))
  resizeCell(resize.index, row - cell.row, column - cell.column)
}

function resizeWithKey(event: KeyboardEvent, index: number): void {
  const deltas: Record<string, readonly [number, number]> = {
    ArrowUp: [-1, 0], ArrowDown: [1, 0], ArrowLeft: [0, -1], ArrowRight: [0, 1],
  }
  const change = deltas[event.key]
  const cell = layout.value.cells[index]
  if (!change || !cell) return
  event.preventDefault()
  selection.value = index
  resizeCell(index, cell.rowSpan + change[0], cell.columnSpan + change[1])
}

function setSpan(key: 'rowSpan' | 'columnSpan', event: Event): void {
  if (selection.value === null || !selectedCell.value) return
  const input = event.target as HTMLInputElement
  const next = { ...selectedCell.value, [key]: input.valueAsNumber }
  resizeCell(selection.value, next.rowSpan, next.columnSpan)
  input.value = String(selectedCell.value[key])
}

async function importLayout(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return
  try {
    loadLayout(parseCustomLayout(await file.text()))
  } catch (exception) {
    error.value = exception instanceof Error ? exception.message : '无法读取布局'
  }
}

function exportLayout(): void {
  downloadBlob(new Blob([json.value], { type: 'application/json' }), 'li-pic-layout.json')
}

function applyLayout(): void {
  if (!layout.value.cells.length) return
  editor.applyCustomLayout(layout.value)
  toast.success('已应用自定义布局')
  emit('apply')
}
</script>

<template>
  <div class="custom-workspace">
    <aside class="photo-sidebar custom-controls" aria-labelledby="layout-settings">
      <h2 id="layout-settings">布局设置</h2>
      <form class="grid-dimensions" @submit.prevent="initializeGrid">
        <label>行数 <input v-model.number="rows" type="number" min="1" :max="MAX_GRID_SIZE" required /></label>
        <label>列数 <input v-model.number="columns" type="number" min="1" :max="MAX_GRID_SIZE" required /></label>
        <button class="photo-button primary" type="submit">初始化网格</button>
      </form>
      <input ref="fileInput" type="file" accept="application/json,.json" hidden @change="importLayout" />
      <button type="button" class="photo-button outline" @click="fileInput?.click()"><Upload :size="17" />导入布局文件</button>
      <p v-if="error" role="alert" class="grid-error">{{ error }}</p>
    </aside>

    <main class="custom-main">
      <div class="grid-tools" role="group" aria-label="网格工具">
        <button type="button" class="photo-button" :disabled="!emptyCells.length" @click="addCell()"><Plus :size="16" />添加单元格</button>
        <button type="button" class="photo-button" :disabled="selection === null" @click="removeSelected"><Eraser :size="16" />删除单元格</button>
        <button type="button" class="photo-button" :disabled="!emptyCells.length" @click="fillGrid"><Grid2X2 :size="16" />自动填充空单元格</button>
        <button type="button" class="photo-button danger" :disabled="!layout.cells.length" @click="clearOpen = true">
          <RotateCcw :size="16" />重置布局
        </button>
      </div>

      <div class="custom-grid-frame">
        <div ref="grid" class="custom-grid" aria-label="自定义布局网格"
          :style="{ gridTemplate: 'repeat(' + layout.rows + ', minmax(0, 1fr)) / repeat(' + layout.columns + ', minmax(0, 1fr))' }">
          <button v-for="cell in emptyCells" :key="'empty-' + cell.row + '-' + cell.column" type="button"
            class="empty-grid-cell" :style="geometry(cell)"
            :aria-label="'在第 ' + (cell.row + 1) + ' 行、第 ' + (cell.column + 1) + ' 列添加单元格'" @click="addCell(cell)">
            <Plus :size="15" />
          </button>
          <div v-for="(cell, index) in layout.cells" :key="cell.row + '-' + cell.column" class="filled-grid-cell"
            :class="{ 'selected-cell': selection === index }" :style="geometry(cell)">
            <button type="button" class="select-grid-cell" :aria-pressed="selection === index"
              :aria-label="'选中第 ' + (cell.row + 1) + ' 行、第 ' + (cell.column + 1) + ' 列的单元格'" @click="selection = index">
              {{ index + 1 }}
            </button>
            <button v-if="selection === index" type="button" class="resize-grid-cell" aria-label="拖动或使用方向键调整单元格尺寸"
              @pointerdown.prevent="startResize($event, index)" @pointermove="dragResize" @pointerup="resize = undefined"
              @pointercancel="resize = undefined" @lostpointercapture="resize = undefined" @keydown="resizeWithKey($event, index)"></button>
          </div>
        </div>
      </div>
      <p class="grid-hint">点击空位添加单元格。选中单元格后，拖动右下角调整大小。</p>
    </main>

    <aside class="photo-sidebar custom-output" aria-labelledby="layout-json">
      <div v-if="selectedCell" class="grid-dimensions selected-dimensions">
        <label>跨行 <input type="number" min="1" :max="layout.rows - selectedCell.row" :value="selectedCell.rowSpan" @change="setSpan('rowSpan', $event)" /></label>
        <label>跨列 <input type="number" min="1" :max="layout.columns - selectedCell.column" :value="selectedCell.columnSpan" @change="setSpan('columnSpan', $event)" /></label>
      </div>
      <h2 id="layout-json">当前布局 JSON</h2>
      <label class="layout-format">文件格式 <select v-model="jsonFormat" aria-label="布局文件格式">
        <option value="li-pic">Li Pic</option><option value="haopin">好拼兼容</option>
      </select></label>
      <textarea readonly :value="json" aria-labelledby="layout-json" rows="10"></textarea>
      <button type="button" class="photo-button primary" :disabled="!layout.cells.length" @click="applyLayout">使用此布局拼图</button>
      <button type="button" class="photo-button outline" @click="exportLayout"><Download :size="17" />导出布局文件</button>
    </aside>

    <ConfirmDialog v-model:open="clearOpen" title="重置自定义布局？" description="当前网格的单元格将被移除。"
      confirm-label="重置布局" @confirm="loadLayout(createLayout(layout.rows, layout.columns))" />
  </div>
</template>
