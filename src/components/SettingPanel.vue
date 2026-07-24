<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import LayerSettingPanel from '@/components/LayerSettingPanel.vue'
import {
  CANVAS_RATIOS,
  createCustomRatioId,
  getCanvasRatio,
} from '@/core/layout'
import { useEditorStore } from '@/store/editor'

const editor = useEditorStore()
const customWidth = ref(7)
const customHeight = ref(5)
const isCustomRatio = computed(() => editor.canvas.ratioId.startsWith('custom:'))
const hasOverlayLayer = computed(() =>
  editor.layers.some(
    (layer) =>
      layer.id === editor.selectedLayerId &&
      (layer.type === 'text' || layer.type === 'shape'),
  ),
)

watch(
  () => editor.canvas.ratioId,
  (ratioId) => {
    if (!ratioId.startsWith('custom:')) return
    const ratio = getCanvasRatio(ratioId)
    customWidth.value = ratio.width
    customHeight.value = ratio.height
  },
  { immediate: true },
)

function numberValue(event: Event): number {
  return Number((event.target as HTMLInputElement).value)
}

function applyCustomRatio(): void {
  editor.updateCanvas({
    ratioId: createCustomRatioId(customWidth.value, customHeight.value),
  })
}

function swapCustomRatio(): void {
  const width = customWidth.value
  customWidth.value = customHeight.value
  customHeight.value = width
  applyCustomRatio()
}
</script>

<template>
  <aside aria-labelledby="settings-title">
    <LayerSettingPanel />

    <div :class="hasOverlayLayer ? 'mt-6 border-t border-slate-200 pt-6' : ''">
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

      <form
        class="mt-3 rounded-xl border p-3 transition"
        :class="
          isCustomRatio
            ? 'border-brand-400 bg-brand-50/70'
            : 'border-slate-200 bg-slate-50'
        "
        @submit.prevent="applyCustomRatio"
      >
        <div class="flex items-center justify-between">
          <span class="control-label">自定义比例</span>
          <button
            type="button"
            class="text-xs font-600 text-brand-600 hover:text-brand-700"
            @click="swapCustomRatio"
          >
            交换宽高
          </button>
        </div>
        <div class="mt-2 grid grid-cols-[1fr_auto_1fr_auto] items-center gap-2">
          <input
            v-model.number="customWidth"
            class="min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-2 text-center text-sm text-slate-700 outline-none focus:border-brand-500"
            type="number"
            min="1"
            max="10000"
            step="1"
            aria-label="自定义宽度比例"
          />
          <span class="text-sm text-slate-400">:</span>
          <input
            v-model.number="customHeight"
            class="min-w-0 rounded-lg border border-slate-200 bg-white px-2 py-2 text-center text-sm text-slate-700 outline-none focus:border-brand-500"
            type="number"
            min="1"
            max="10000"
            step="1"
            aria-label="自定义高度比例"
          />
          <button
            type="submit"
            class="rounded-lg bg-brand-600 px-3 py-2 text-xs font-600 text-white transition hover:bg-brand-700"
          >
            应用
          </button>
        </div>
      </form>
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
