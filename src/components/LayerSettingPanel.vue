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
import { SwitchRoot, SwitchThumb } from 'reka-ui'

import { useEditorStore } from '@/store/editor'

const editor = useEditorStore()
const selectedLayer = computed(() =>
  editor.layers.find((layer) => layer.id === editor.selectedLayerId),
)

function numberValue(event: Event): number {
  return Number((event.target as HTMLInputElement).value)
}

function stringValue(event: Event): string {
  return (event.target as HTMLInputElement | HTMLSelectElement).value
}
</script>

<template>
  <section
    v-if="selectedLayer?.type === 'text' || selectedLayer?.type === 'shape'"
    class="rounded-2xl border border-brand-100 bg-gradient-to-b from-brand-50/70 to-white p-4"
    aria-labelledby="layer-settings-title"
  >
    <div class="flex items-center gap-3">
      <div class="grid h-9 w-9 place-items-center rounded-xl bg-white text-brand-600 shadow-sm">
        <Type v-if="selectedLayer.type === 'text'" :size="18" />
        <Shapes v-else :size="18" />
      </div>
      <div>
        <h2 id="layer-settings-title" class="m-0 text-sm font-700 text-slate-800">
          {{ selectedLayer.type === 'text' ? '文字属性' : '形状属性' }}
        </h2>
        <p class="mb-0 mt-0.5 text-xs text-slate-400">调整当前选中图层</p>
      </div>
    </div>

    <div v-if="selectedLayer.type === 'text'" class="mt-5 space-y-5">
      <label class="block">
        <span class="control-label">文字内容</span>
        <textarea
          class="mt-2 min-h-20 w-full resize-y rounded-xl border border-slate-200 bg-white px-3 py-2.5 text-sm text-slate-700 outline-none transition focus:border-brand-500 focus:ring-3 focus:ring-brand-500/15"
          maxlength="100"
          :value="selectedLayer.text"
          @input="
            editor.updateTextLayer(selectedLayer.id, {
              text: stringValue($event),
            })
          "
        ></textarea>
      </label>

      <label class="block">
        <span class="control-label">字体</span>
        <select
          class="mt-2 w-full rounded-xl border border-slate-200 bg-white px-3 py-2 text-sm text-slate-600 outline-none focus:border-brand-500"
          :value="selectedLayer.fontFamily"
          @change="
            editor.updateTextLayer(selectedLayer.id, {
              fontFamily: stringValue($event),
            })
          "
        >
          <option value="sans-serif">无衬线体</option>
          <option value="serif">衬线体</option>
          <option value="monospace">等宽字体</option>
          <option value="cursive">手写字体</option>
        </select>
      </label>

      <label class="block">
        <span class="flex items-center justify-between">
          <span class="control-label">字号</span>
          <output class="text-xs font-600 text-slate-600">
            {{ Math.round(selectedLayer.fontSize) }} px
          </output>
        </span>
        <input
          class="mt-2 w-full accent-brand-600"
          type="range"
          min="12"
          max="180"
          step="1"
          :value="selectedLayer.fontSize"
          @input="
            editor.updateTextLayer(selectedLayer.id, {
              fontSize: numberValue($event),
            })
          "
        />
      </label>

      <div class="grid grid-cols-[1fr_auto] gap-3">
        <div>
          <span class="control-label">字重</span>
          <div class="mt-2 flex overflow-hidden rounded-xl border border-slate-200 bg-white">
            <button
              v-for="weight in ([400, 500, 600, 700] as const)"
              :key="weight"
              type="button"
              class="flex-1 border-r border-slate-100 px-1.5 py-2 text-xs last:border-r-0"
              :class="
                selectedLayer.fontWeight === weight
                  ? 'bg-brand-50 font-700 text-brand-700'
                  : 'text-slate-500 hover:bg-slate-50'
              "
              @click="editor.updateTextLayer(selectedLayer.id, { fontWeight: weight })"
            >
              {{ weight }}
            </button>
          </div>
        </div>
        <label>
          <span class="control-label">颜色</span>
          <input
            class="mt-2 block h-9 w-12 cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
            type="color"
            :value="selectedLayer.color"
            @input="
              editor.updateTextLayer(selectedLayer.id, {
                color: stringValue($event),
              })
            "
          />
        </label>
      </div>

      <div>
        <span class="control-label">对齐</span>
        <div class="mt-2 grid grid-cols-3 gap-2">
          <button
            v-for="option in [
              { value: 'left' as const, icon: AlignLeft, label: '左对齐' },
              { value: 'center' as const, icon: AlignCenter, label: '居中' },
              { value: 'right' as const, icon: AlignRight, label: '右对齐' },
            ]"
            :key="option.value"
            type="button"
            class="grid place-items-center rounded-lg border py-2 transition"
            :class="
              selectedLayer.textAlign === option.value
                ? 'border-brand-500 bg-brand-50 text-brand-700'
                : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
            "
            :aria-label="option.label"
            @click="
              editor.updateTextLayer(selectedLayer.id, {
                textAlign: option.value,
              })
            "
          >
            <component :is="option.icon" :size="16" />
          </button>
        </div>
      </div>
    </div>

    <div v-else-if="selectedLayer.type === 'shape'" class="mt-5 space-y-5">
      <div>
        <span class="control-label">形状类型</span>
        <div class="mt-2 grid grid-cols-3 gap-2">
          <button
            v-for="option in [
              { value: 'rectangle' as const, icon: Square, label: '方框' },
              { value: 'circle' as const, icon: Circle, label: '圆形' },
              { value: 'arrow' as const, icon: MoveRight, label: '箭头' },
            ]"
            :key="option.value"
            type="button"
            class="grid place-items-center rounded-lg border py-2 transition"
            :class="
              selectedLayer.shape === option.value
                ? 'border-brand-500 bg-brand-50 text-brand-700'
                : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
            "
            :aria-label="option.label"
            @click="
              editor.updateShapeLayer(selectedLayer.id, {
                shape: option.value,
              })
            "
          >
            <component :is="option.icon" :size="17" />
          </button>
        </div>
      </div>

      <div
        v-if="selectedLayer.shape !== 'arrow'"
        class="flex items-center justify-between rounded-xl border border-slate-200 bg-white px-3 py-2.5"
      >
        <div>
          <span class="block text-sm font-600 text-slate-600">填充形状</span>
          <span class="mt-0.5 block text-xs text-slate-400">标注场景建议保持透明</span>
        </div>
        <SwitchRoot
          :model-value="selectedLayer.fillEnabled"
          class="relative h-6 w-11 rounded-full bg-slate-200 transition data-[state=checked]:bg-brand-600"
          @update:model-value="
            editor.updateShapeLayer(selectedLayer.id, {
              fillEnabled: $event,
            })
          "
        >
          <SwitchThumb
            class="block h-5 w-5 translate-x-0.5 rounded-full bg-white shadow-sm transition-transform will-change-transform data-[state=checked]:translate-x-5"
          />
        </SwitchRoot>
      </div>

      <div class="grid grid-cols-2 gap-4">
        <label v-if="selectedLayer.shape !== 'arrow' && selectedLayer.fillEnabled">
          <span class="control-label">填充颜色</span>
          <input
            class="mt-2 block h-10 w-full cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
            type="color"
            :value="selectedLayer.fill"
            @input="
              editor.updateShapeLayer(selectedLayer.id, {
                fill: stringValue($event),
              })
            "
          />
        </label>
        <label
          :class="
            selectedLayer.shape === 'arrow' || !selectedLayer.fillEnabled
              ? 'col-span-2'
              : ''
          "
        >
          <span class="control-label">
            {{ selectedLayer.shape === 'arrow' ? '箭头颜色' : '描边颜色' }}
          </span>
          <input
            class="mt-2 block h-10 w-full cursor-pointer rounded-lg border border-slate-200 bg-white p-1"
            type="color"
            :value="selectedLayer.stroke"
            @input="
              editor.updateShapeLayer(selectedLayer.id, {
                stroke: stringValue($event),
              })
            "
          />
        </label>
      </div>

      <div>
        <span class="control-label">线型</span>
        <div class="mt-2 grid grid-cols-2 gap-2">
          <button
            v-for="option in [
              { value: 'solid' as const, label: '实线' },
              { value: 'dashed' as const, label: '虚线' },
            ]"
            :key="option.value"
            type="button"
            class="rounded-lg border px-3 py-2 text-xs transition"
            :class="
              selectedLayer.strokeStyle === option.value
                ? 'border-brand-500 bg-brand-50 font-600 text-brand-700'
                : 'border-slate-200 bg-white text-slate-500 hover:border-slate-300'
            "
            @click="
              editor.updateShapeLayer(selectedLayer.id, {
                strokeStyle: option.value,
              })
            "
          >
            {{ option.label }}
          </button>
        </div>
      </div>

      <label class="block">
        <span class="flex items-center justify-between">
          <span class="control-label">透明度</span>
          <output class="text-xs font-600 text-slate-600">
            {{ Math.round(selectedLayer.opacity * 100) }}%
          </output>
        </span>
        <input
          class="mt-2 w-full accent-brand-600"
          type="range"
          min="0.05"
          max="1"
          step="0.05"
          :value="selectedLayer.opacity"
          @input="
            editor.updateShapeLayer(selectedLayer.id, {
              opacity: numberValue($event),
            })
          "
        />
      </label>

      <label class="block">
        <span class="flex items-center justify-between">
          <span class="control-label">描边粗细</span>
          <output class="text-xs font-600 text-slate-600">
            {{ selectedLayer.strokeWidth }} px
          </output>
        </span>
        <input
          class="mt-2 w-full accent-brand-600"
          type="range"
          min="1"
          max="12"
          step="1"
          :value="selectedLayer.strokeWidth"
          @input="
            editor.updateShapeLayer(selectedLayer.id, {
              strokeWidth: numberValue($event),
            })
          "
        />
      </label>
    </div>

    <div class="mt-5 border-t border-brand-100 pt-5">
      <label class="block">
        <span class="flex items-center justify-between">
          <span class="control-label flex items-center gap-1.5">
            <RotateCw :size="14" />
            旋转
          </span>
          <output class="text-xs font-600 text-slate-600">
            {{ Math.round(selectedLayer.rotate) }}°
          </output>
        </span>
        <input
          class="mt-2 w-full accent-brand-600"
          type="range"
          min="-180"
          max="180"
          step="1"
          :value="selectedLayer.rotate"
          @input="editor.updateLayerRotation(selectedLayer.id, numberValue($event))"
        />
      </label>

      <div class="mt-4 grid grid-cols-2 gap-2">
        <button
          type="button"
          class="icon-button gap-2 px-2 text-xs"
          @click="editor.moveLayerOrder(selectedLayer.id, 'forward')"
        >
          <ArrowUpToLine :size="15" />
          上移一层
        </button>
        <button
          type="button"
          class="icon-button gap-2 px-2 text-xs"
          @click="editor.moveLayerOrder(selectedLayer.id, 'backward')"
        >
          <ArrowDownToLine :size="15" />
          下移一层
        </button>
      </div>

      <button
        type="button"
        class="mt-3 flex w-full items-center justify-center gap-2 rounded-xl border border-red-100 bg-red-50 px-3 py-2 text-sm font-600 text-red-600 transition hover:bg-red-100"
        @click="editor.removeLayer(selectedLayer.id)"
      >
        <Trash2 :size="16" />
        删除图层
      </button>
    </div>
  </section>
</template>
