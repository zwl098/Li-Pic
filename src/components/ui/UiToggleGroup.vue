<script setup lang="ts">
import type { Component, CSSProperties } from 'vue'
import { computed } from 'vue'
import { ToggleGroupItem, ToggleGroupRoot } from 'reka-ui'

const props = withDefaults(
  defineProps<{
    modelValue: string | number
    options: readonly {
      value: string | number
      label?: string
      icon?: Component
      title?: string
    }[]
    columns?: number
    compact?: boolean
  }>(),
  {
    columns: 3,
    compact: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string | number]
}>()

const gridStyle = computed<CSSProperties>(() => ({
  gridTemplateColumns: `repeat(${props.columns}, minmax(0, 1fr))`,
}))

function updateValue(value: unknown): void {
  const rawValue = Array.isArray(value) ? value[0] : value
  const option = props.options.find((item) => String(item.value) === String(rawValue))
  if (option) emit('update:modelValue', option.value)
}
</script>

<template>
  <ToggleGroupRoot
    type="single"
    class="grid gap-1.5"
    :style="gridStyle"
    :model-value="String(modelValue)"
    @update:model-value="updateValue"
  >
    <ToggleGroupItem
      v-for="option in options"
      :key="option.value"
      :value="String(option.value)"
      class="flex items-center justify-center gap-1.5 rounded-lg border border-slate-200 bg-white text-slate-500 outline-none transition hover:border-slate-300 hover:bg-slate-50 focus:ring-3 focus:ring-brand-500/12 data-[state=on]:border-brand-400 data-[state=on]:bg-brand-50 data-[state=on]:font-600 data-[state=on]:text-brand-700"
      :class="compact ? 'h-8 px-1.5 text-xs' : 'h-9 px-2 text-xs'"
      :title="option.title"
      :aria-label="option.title ?? option.label"
    >
      <component :is="option.icon" v-if="option.icon" :size="16" />
      <span v-if="option.label">{{ option.label }}</span>
    </ToggleGroupItem>
  </ToggleGroupRoot>
</template>
