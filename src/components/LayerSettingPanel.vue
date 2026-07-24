<script setup lang="ts">
import { computed } from 'vue'
import {
  AlignCenter,
  AlignLeft,
  AlignRight,
  ArrowDownToLine,
  ArrowUpToLine,
  Circle,
  MoveRight,
  RotateCw,
  Shapes,
  Square,
  Trash2,
  Type,
} from '@lucide/vue'

import UiButton from '@/components/ui/UiButton.vue'
import UiColorPicker from '@/components/ui/UiColorPicker.vue'
import UiField from '@/components/ui/UiField.vue'
import UiSelect from '@/components/ui/UiSelect.vue'
import UiSlider from '@/components/ui/UiSlider.vue'
import UiSwitch from '@/components/ui/UiSwitch.vue'
import UiTextarea from '@/components/ui/UiTextarea.vue'
import UiToggleGroup from '@/components/ui/UiToggleGroup.vue'
import { useEditorStore } from '@/store/editor'
import type { ShapeLayer, TextLayer } from '@/types/editor'

const editor = useEditorStore()
const selectedLayer = computed(() =>
  editor.layers.find((layer) => layer.id === editor.selectedLayerId),
)

const fontOptions = [
  { value: 'sans-serif', label: '无衬线体' },
  { value: 'serif', label: '衬线体' },
  { value: 'monospace', label: '等宽字体' },
  { value: 'cursive', label: '手写字体' },
] as const
const weightOptions = [400, 500, 600, 700].map((value) => ({
  value,
  label: String(value),
}))
const alignOptions = [
  { value: 'left', icon: AlignLeft, title: '左对齐' },
  { value: 'center', icon: AlignCenter, title: '居中' },
  { value: 'right', icon: AlignRight, title: '右对齐' },
] as const
const shapeOptions = [
  { value: 'rectangle', icon: Square, title: '方框' },
  { value: 'circle', icon: Circle, title: '圆形' },
  { value: 'arrow', icon: MoveRight, title: '箭头' },
] as const
const strokeOptions = [
  { value: 'solid', label: '实线' },
  { value: 'dashed', label: '虚线' },
] as const

function textLayer(): TextLayer | undefined {
  return selectedLayer.value?.type === 'text' ? selectedLayer.value : undefined
}

function shapeLayer(): ShapeLayer | undefined {
  return selectedLayer.value?.type === 'shape' ? selectedLayer.value : undefined
}

function setFontWeight(value: string | number): void {
  const layer = textLayer()
  if (layer) {
    editor.updateTextLayer(layer.id, {
      fontWeight: Number(value) as TextLayer['fontWeight'],
    })
  }
}

function setTextAlign(value: string | number): void {
  const layer = textLayer()
  if (layer) {
    editor.updateTextLayer(layer.id, {
      textAlign: String(value) as TextLayer['textAlign'],
    })
  }
}

function setShape(value: string | number): void {
  const layer = shapeLayer()
  if (layer) {
    editor.updateShapeLayer(layer.id, {
      shape: String(value) as ShapeLayer['shape'],
    })
  }
}

function setStrokeStyle(value: string | number): void {
  const layer = shapeLayer()
  if (layer) {
    editor.updateShapeLayer(layer.id, {
      strokeStyle: String(value) as ShapeLayer['strokeStyle'],
    })
  }
}
</script>

<template>
  <section
    v-if="selectedLayer?.type === 'text' || selectedLayer?.type === 'shape'"
    class="rounded-xl border border-brand-100 bg-brand-50/35 p-4"
    aria-labelledby="layer-settings-title"
  >
    <div class="flex items-center gap-3">
      <div class="grid h-8 w-8 place-items-center rounded-lg bg-white text-brand-600 shadow-sm">
        <Type v-if="selectedLayer.type === 'text'" :size="17" />
        <Shapes v-else :size="17" />
      </div>
      <div>
        <h2 id="layer-settings-title" class="m-0 text-sm font-700 text-slate-800">
          {{ selectedLayer.type === 'text' ? '文字属性' : '形状属性' }}
        </h2>
        <p class="mb-0 mt-0.5 text-xs text-slate-400">调整当前选中图层</p>
      </div>
    </div>

    <div v-if="selectedLayer.type === 'text'" class="mt-5 space-y-5">
      <UiField label="文字内容">
        <UiTextarea
          :model-value="selectedLayer.text"
          maxlength="100"
          @update:model-value="
            editor.updateTextLayer(selectedLayer.id, { text: $event })
          "
        />
      </UiField>

      <UiField label="字体">
        <UiSelect
          :model-value="selectedLayer.fontFamily"
          :options="fontOptions"
          @update:model-value="
            editor.updateTextLayer(selectedLayer.id, { fontFamily: $event })
          "
        />
      </UiField>

      <UiField label="字号" :value="`${Math.round(selectedLayer.fontSize)} px`">
        <UiSlider
          :model-value="selectedLayer.fontSize"
          :min="12"
          :max="180"
          :step="1"
          @update:model-value="
            editor.updateTextLayer(selectedLayer.id, { fontSize: $event })
          "
        />
      </UiField>

      <div class="grid grid-cols-[1fr_88px] gap-3">
        <UiField label="字重">
          <UiToggleGroup
            :model-value="selectedLayer.fontWeight"
            :options="weightOptions"
            :columns="4"
            compact
            @update:model-value="setFontWeight"
          />
        </UiField>
        <UiField label="颜色">
          <UiColorPicker
            :model-value="selectedLayer.color"
            @update:model-value="
              editor.updateTextLayer(selectedLayer.id, { color: $event })
            "
          />
        </UiField>
      </div>

      <UiField label="对齐">
        <UiToggleGroup
          :model-value="selectedLayer.textAlign"
          :options="alignOptions"
          :columns="3"
          @update:model-value="setTextAlign"
        />
      </UiField>
    </div>

    <div v-else-if="selectedLayer.type === 'shape'" class="mt-5 space-y-5">
      <UiField label="形状类型">
        <UiToggleGroup
          :model-value="selectedLayer.shape"
          :options="shapeOptions"
          :columns="3"
          @update:model-value="setShape"
        />
      </UiField>

      <div
        v-if="selectedLayer.shape !== 'arrow'"
        class="rounded-lg border border-slate-200 bg-white px-3 py-2.5"
      >
        <UiSwitch
          :model-value="selectedLayer.fillEnabled"
          label="填充形状"
          description="标注场景建议保持透明"
          @update:model-value="
            editor.updateShapeLayer(selectedLayer.id, { fillEnabled: $event })
          "
        />
      </div>

      <div class="grid grid-cols-2 gap-3">
        <UiField
          v-if="selectedLayer.shape !== 'arrow' && selectedLayer.fillEnabled"
          label="填充颜色"
        >
          <UiColorPicker
            :model-value="selectedLayer.fill"
            @update:model-value="
              editor.updateShapeLayer(selectedLayer.id, { fill: $event })
            "
          />
        </UiField>
        <UiField
          :class="
            selectedLayer.shape === 'arrow' || !selectedLayer.fillEnabled
              ? 'col-span-2'
              : ''
          "
          :label="selectedLayer.shape === 'arrow' ? '箭头颜色' : '描边颜色'"
        >
          <UiColorPicker
            :model-value="selectedLayer.stroke"
            @update:model-value="
              editor.updateShapeLayer(selectedLayer.id, { stroke: $event })
            "
          />
        </UiField>
      </div>

      <UiField label="线型">
        <UiToggleGroup
          :model-value="selectedLayer.strokeStyle"
          :options="strokeOptions"
          :columns="2"
          compact
          @update:model-value="setStrokeStyle"
        />
      </UiField>

      <UiField
        label="透明度"
        :value="`${Math.round(selectedLayer.opacity * 100)}%`"
      >
        <UiSlider
          :model-value="selectedLayer.opacity"
          :min="0.05"
          :max="1"
          :step="0.05"
          @update:model-value="
            editor.updateShapeLayer(selectedLayer.id, { opacity: $event })
          "
        />
      </UiField>

      <UiField label="描边粗细" :value="`${selectedLayer.strokeWidth} px`">
        <UiSlider
          :model-value="selectedLayer.strokeWidth"
          :min="1"
          :max="12"
          :step="1"
          @update:model-value="
            editor.updateShapeLayer(selectedLayer.id, { strokeWidth: $event })
          "
        />
      </UiField>
    </div>

    <div class="mt-5 border-t border-brand-100 pt-5">
      <UiField
        label="旋转"
        :value="`${Math.round(selectedLayer.rotate)}°`"
      >
        <template #default>
          <div class="flex items-center gap-2">
            <RotateCw :size="14" class="shrink-0 text-slate-400" />
            <UiSlider
              :model-value="selectedLayer.rotate"
              :min="-180"
              :max="180"
              :step="1"
              @update:model-value="
                editor.updateLayerRotation(selectedLayer.id, $event)
              "
            />
          </div>
        </template>
      </UiField>

      <div class="mt-4 grid grid-cols-2 gap-2">
        <UiButton
          size="sm"
          @click="editor.moveLayerOrder(selectedLayer.id, 'forward')"
        >
          <template #icon><ArrowUpToLine :size="15" /></template>
          上移一层
        </UiButton>
        <UiButton
          size="sm"
          @click="editor.moveLayerOrder(selectedLayer.id, 'backward')"
        >
          <template #icon><ArrowDownToLine :size="15" /></template>
          下移一层
        </UiButton>
      </div>

      <UiButton
        class="mt-3"
        variant="danger"
        block
        @click="editor.removeLayer(selectedLayer.id)"
      >
        <template #icon><Trash2 :size="16" /></template>
        删除图层
      </UiButton>
    </div>
  </section>
</template>
