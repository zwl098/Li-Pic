<script setup lang="ts">
withDefaults(
  defineProps<{
    modelValue: string
    compact?: boolean
  }>(),
  {
    compact: false,
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string]
}>()
</script>

<template>
  <label
    class="relative flex h-9 cursor-pointer items-center rounded-lg border border-slate-200 bg-white transition hover:border-slate-300 focus-within:border-brand-400 focus-within:ring-3 focus-within:ring-brand-500/12"
    :class="compact ? 'w-11 justify-center p-1.5' : 'w-full gap-2 px-2.5'"
  >
    <span
      class="h-5 w-5 shrink-0 rounded-md border border-black/8 shadow-inner"
      :style="{ backgroundColor: modelValue }"
    ></span>
    <span
      v-if="!compact"
      class="truncate font-mono text-xs uppercase text-slate-500"
    >
      {{ modelValue }}
    </span>
    <input
      class="absolute inset-0 h-full w-full cursor-pointer opacity-0"
      type="color"
      :value="modelValue"
      @input="
        emit(
          'update:modelValue',
          ($event.target as HTMLInputElement).value,
        )
      "
    />
  </label>
</template>
