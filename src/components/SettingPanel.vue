<script setup lang="ts">
import { CANVAS_RATIOS } from '@/core/layout'
import { useEditorStore } from '@/store/editor'

const editor = useEditorStore()

function numberValue(event: Event): number {
  return Number((event.target as HTMLInputElement).value)
}
</script>

<template>
  <aside aria-labelledby="settings-title">
    <div>
      <h2 id="settings-title" class="panel-title m-0">画布设置</h2>
      <p class="mb-0 mt-1 text-xs text-slate-400">调整比例和拼图样式</p>
    </div>

    <div class="mt-5">
      <span class="control-label">画布比例</span>
      <div class="mt-2 grid grid-cols-3 gap-2">
        <button
          v-for="ratio in CANVAS_RATIOS"
          :key="ratio.id"
          type="button"
          class="rounded-lg border px-2 py-2 text-xs transition"
          :class="
            editor.canvas.ratioId === ratio.id
              ? 'border-brand-500 bg-brand-50 text-brand-700'
              : 'border-slate-200 text-slate-600 hover:border-slate-300'
          "
          @click="editor.updateCanvas({ ratioId: ratio.id })"
        >
          {{ ratio.label }}
        </button>
      </div>
    </div>

    <div class="mt-6 space-y-5">
      <label class="block">
        <span class="flex items-center justify-between">
          <span class="control-label">图片间距</span>
          <output class="text-xs font-600 text-slate-600">{{ editor.canvas.gap }} px</output>
        </span>
        <input
          class="mt-2 w-full accent-brand-600"
          type="range"
          min="0"
          max="40"
          step="1"
          :value="editor.canvas.gap"
          @input="editor.updateCanvas({ gap: numberValue($event) })"
        />
      </label>

      <label class="block">
        <span class="flex items-center justify-between">
          <span class="control-label">圆角</span>
          <output class="text-xs font-600 text-slate-600">{{ editor.canvas.radius }} px</output>
        </span>
        <input
          class="mt-2 w-full accent-brand-600"
          type="range"
          min="0"
          max="48"
          step="1"
          :value="editor.canvas.radius"
          @input="editor.updateCanvas({ radius: numberValue($event) })"
        />
      </label>

      <label class="flex items-center justify-between">
        <span>
          <span class="control-label block">背景颜色</span>
          <span class="mt-1 block text-xs text-slate-400">{{ editor.canvas.backgroundColor }}</span>
        </span>
        <input
          class="h-9 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
          type="color"
          :value="editor.canvas.backgroundColor"
          @input="
            editor.updateCanvas({
              backgroundColor: ($event.target as HTMLInputElement).value,
            })
          "
        />
      </label>
    </div>
  </aside>
</template>
