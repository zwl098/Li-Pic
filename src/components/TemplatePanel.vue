<script setup lang="ts">
import { Plus } from '@lucide/vue'
import type { CSSProperties } from 'vue'

import { getGridPlacement } from '@/core/layout'
import { PRESET_LAYOUT_GROUPS } from '@/core/presetLayouts'
import { useEditorStore } from '@/store/editor'
import type { GridDimensions, LayoutSlot } from '@/types/editor'

const emit = defineEmits<{ custom: []; select: [] }>()
const editor = useEditorStore()

function previewStyle(slot: LayoutSlot, grid: GridDimensions): CSSProperties {
  const { row, column, rowSpan, columnSpan } = getGridPlacement(slot, grid)
  return {
    gridRow: `${row + 1} / span ${rowSpan}`,
    gridColumn: `${column + 1} / span ${columnSpan}`,
  }
}

function select(templateId: string): void {
  editor.setTemplate(templateId)
  emit('select')
}
</script>

<template>
  <button v-if="editor.customLayout" type="button" class="photo-button custom-saved"
    :aria-pressed="editor.templateId === 'custom'" @click="select('custom')">
    自定义布局（{{ editor.customLayout.cells.length }} 张）
  </button>
  <section v-for="group in PRESET_LAYOUT_GROUPS" :key="group.imageCount" class="template-group"
    :aria-labelledby="'template-group-' + group.imageCount">
    <h3 :id="'template-group-' + group.imageCount">{{ group.imageCount }} 张图片</h3>
    <div class="template-options">
      <button v-for="template in group.templates" :key="template.id" type="button" class="template-preview"
        :title="template.name" :aria-label="template.name" :aria-pressed="editor.templateId === template.id"
        @click="select(template.id)">
        <span class="preview-grid" aria-hidden="true" :style="{
          gridTemplateRows: 'repeat(' + template.grid.rows + ', minmax(0, 1fr))',
          gridTemplateColumns: 'repeat(' + template.grid.columns + ', minmax(0, 1fr))',
        }">
          <span v-for="slot in template.slots" :key="slot.id" class="preview-cell"
            :style="previewStyle(slot, template.grid)"></span>
        </span>
      </button>
      <button type="button" class="template-preview custom-preview" :aria-label="group.imageCount + ' 张图片的自定义布局'"
        @click="emit('custom')">
        <span class="custom-preview-content"><Plus :size="20" /><span>自定义</span></span>
      </button>
    </div>
  </section>
</template>
