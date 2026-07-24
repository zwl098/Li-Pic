<script setup lang="ts">
defineProps<{
  label: string
  forId?: string
  hint?: string
  value?: string
}>()
</script>

<template>
  <div>
    <div class="flex min-h-5 items-center justify-between gap-3">
      <label :for="forId" class="control-label">{{ label }}</label>
      <span v-if="value" class="text-xs font-600 tabular-nums text-slate-600">
        {{ value }}
      </span>
    </div>
    <div class="mt-2">
      <slot />
    </div>
    <p v-if="hint" class="mb-0 mt-1.5 text-xs leading-5 text-slate-400">
      {{ hint }}
    </p>
  </div>
</template>
