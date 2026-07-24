<script setup lang="ts">
import { Check, ChevronDown } from '@lucide/vue'
import {
  SelectContent,
  SelectItem,
  SelectItemIndicator,
  SelectItemText,
  SelectPortal,
  SelectRoot,
  SelectTrigger,
  SelectValue,
  SelectViewport,
} from 'reka-ui'

defineProps<{
  modelValue: string
  options: readonly { label: string; value: string }[]
  placeholder?: string
}>()

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <SelectRoot
    :model-value="modelValue"
    @update:model-value="typeof $event === 'string' && emit('update:modelValue', $event)"
  >
    <SelectTrigger
      class="ui-control flex w-full items-center justify-between gap-2 px-3"
    >
      <SelectValue v-if="placeholder" :placeholder="placeholder" />
      <SelectValue v-else />
      <ChevronDown :size="15" class="shrink-0 text-slate-400" />
    </SelectTrigger>
    <SelectPortal>
      <SelectContent
        position="popper"
        :side-offset="6"
        class="z-100 min-w-[var(--reka-select-trigger-width)] overflow-hidden rounded-xl border border-slate-200 bg-white p-1.5 shadow-[var(--ui-shadow-popover)]"
      >
        <SelectViewport>
          <SelectItem
            v-for="option in options"
            :key="option.value"
            :value="option.value"
            class="relative flex cursor-default select-none items-center rounded-lg py-2 pl-8 pr-3 text-sm text-slate-600 outline-none data-[highlighted]:bg-slate-100 data-[state=checked]:font-600 data-[state=checked]:text-brand-700"
          >
            <SelectItemIndicator class="absolute left-2.5 text-brand-600">
              <Check :size="15" />
            </SelectItemIndicator>
            <SelectItemText>{{ option.label }}</SelectItemText>
          </SelectItem>
        </SelectViewport>
      </SelectContent>
    </SelectPortal>
  </SelectRoot>
</template>
