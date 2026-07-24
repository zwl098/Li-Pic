<script setup lang="ts">
import { SwitchRoot, SwitchThumb } from 'reka-ui'

defineProps<{
  modelValue: boolean
  label?: string
  description?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: boolean]
}>()
</script>

<template>
  <div class="flex items-center justify-between gap-4">
    <div v-if="label" class="min-w-0">
      <span class="block text-sm font-600 text-slate-600">{{ label }}</span>
      <span v-if="description" class="mt-0.5 block text-xs leading-5 text-slate-400">
        {{ description }}
      </span>
    </div>
    <SwitchRoot
      :model-value="modelValue"
      class="relative h-5.5 w-10 shrink-0 rounded-full bg-slate-200 outline-none transition focus:ring-3 focus:ring-brand-500/15 data-[state=checked]:bg-brand-600"
      @update:model-value="emit('update:modelValue', $event)"
    >
      <SwitchThumb
        class="block h-4.5 w-4.5 translate-x-0.5 rounded-full bg-white shadow-sm transition-transform data-[state=checked]:translate-x-5"
      />
    </SwitchRoot>
  </div>
</template>
