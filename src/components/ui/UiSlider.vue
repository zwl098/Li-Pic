<script setup lang="ts">
import {
  SliderRange,
  SliderRoot,
  SliderThumb,
  SliderTrack,
} from 'reka-ui'

defineProps<{
  modelValue: number
  min: number
  max: number
  step?: number
}>()

const emit = defineEmits<{
  'update:modelValue': [value: number]
}>()

function updateValue(values: number[] | undefined): void {
  const value = values?.[0]
  if (value !== undefined) emit('update:modelValue', value)
}
</script>

<template>
  <SliderRoot
    class="relative flex h-5 w-full touch-none select-none items-center"
    :model-value="[modelValue]"
    :min="min"
    :max="max"
    :step="step ?? 1"
    @update:model-value="updateValue"
  >
    <SliderTrack class="relative h-1.5 flex-1 overflow-hidden rounded-full bg-slate-200">
      <SliderRange class="absolute h-full rounded-full bg-brand-500" />
    </SliderTrack>
    <SliderThumb
      class="block h-4 w-4 rounded-full border-2 border-brand-500 bg-white shadow-sm outline-none transition hover:scale-110 focus:ring-4 focus:ring-brand-500/15"
      aria-label="调整数值"
    />
  </SliderRoot>
</template>
