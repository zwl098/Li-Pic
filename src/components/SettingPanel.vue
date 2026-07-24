<script setup lang="ts">
import { computed, ref, watch } from 'vue'

import LayerSettingPanel from '@/components/LayerSettingPanel.vue'
import UiButton from '@/components/ui/UiButton.vue'
import UiColorPicker from '@/components/ui/UiColorPicker.vue'
import UiField from '@/components/ui/UiField.vue'
import UiInput from '@/components/ui/UiInput.vue'
import UiSlider from '@/components/ui/UiSlider.vue'
import UiToggleGroup from '@/components/ui/UiToggleGroup.vue'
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
const ratioOptions = CANVAS_RATIOS.map((ratio) => ({
  value: ratio.id,
  label: ratio.label,
}))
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

    <div :class="hasOverlayLayer ? 'mt-5 border-t border-slate-200 pt-5' : ''">
      <h2 id="settings-title" class="panel-title m-0">画布设置</h2>
      <p class="mb-0 mt-1 text-xs text-slate-400">调整比例和拼图样式</p>
    </div>

    <div class="mt-5">
      <UiField label="画布比例">
        <UiToggleGroup
          :model-value="editor.canvas.ratioId"
          :options="ratioOptions"
          :columns="3"
          compact
          @update:model-value="
            editor.updateCanvas({ ratioId: String($event) })
          "
        />
      </UiField>

      <form
        class="mt-3 rounded-xl border p-3 transition"
        :class="
          isCustomRatio
            ? 'border-brand-300 bg-brand-50/60'
            : 'border-slate-200 bg-slate-50/70'
        "
        @submit.prevent="applyCustomRatio"
      >
        <div class="flex items-center justify-between">
          <span class="control-label">自定义比例</span>
          <UiButton variant="ghost" size="sm" @click="swapCustomRatio">
            交换宽高
          </UiButton>
        </div>
        <div class="mt-2 grid grid-cols-[1fr_auto_1fr_auto] items-center gap-2">
          <UiInput
            v-model="customWidth"
            type="number"
            align="center"
            min="1"
            max="10000"
            aria-label="自定义宽度比例"
          />
          <span class="text-sm text-slate-400">:</span>
          <UiInput
            v-model="customHeight"
            type="number"
            align="center"
            min="1"
            max="10000"
            aria-label="自定义高度比例"
          />
          <UiButton type="submit" variant="primary" size="sm">应用</UiButton>
        </div>
      </form>
    </div>

    <div class="mt-5 space-y-5">
      <UiField label="图片间距" :value="`${editor.canvas.gap} px`">
        <UiSlider
          :model-value="editor.canvas.gap"
          :min="0"
          :max="40"
          :step="1"
          @update:model-value="editor.updateCanvas({ gap: $event })"
        />
      </UiField>

      <UiField label="圆角" :value="`${editor.canvas.radius} px`">
        <UiSlider
          :model-value="editor.canvas.radius"
          :min="0"
          :max="48"
          :step="1"
          @update:model-value="editor.updateCanvas({ radius: $event })"
        />
      </UiField>

      <UiField label="背景颜色">
        <UiColorPicker
          :model-value="editor.canvas.backgroundColor"
          @update:model-value="
            editor.updateCanvas({ backgroundColor: $event })
          "
        />
      </UiField>
    </div>
  </aside>
</template>
