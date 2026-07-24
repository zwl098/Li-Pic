<script setup lang="ts">
import { computed } from 'vue'
import { LoaderCircle } from '@lucide/vue'

const props = withDefaults(
  defineProps<{
    variant?: 'primary' | 'secondary' | 'ghost' | 'toolbar' | 'danger'
    size?: 'sm' | 'md'
    type?: 'button' | 'submit' | 'reset'
    disabled?: boolean
    loading?: boolean
    block?: boolean
  }>(),
  {
    variant: 'secondary',
    size: 'md',
    type: 'button',
    disabled: false,
    loading: false,
    block: false,
  },
)

const classes = computed(() => [
  'inline-flex items-center justify-center gap-2 rounded-lg font-600 outline-none transition focus:ring-3 focus:ring-brand-500/12 disabled:cursor-not-allowed disabled:opacity-45',
  props.size === 'sm' ? 'h-8 px-2.5 text-xs' : 'h-9 px-3 text-sm',
  props.block ? 'w-full' : '',
  {
    primary:
      'border border-brand-600 bg-brand-600 text-white shadow-sm shadow-brand-600/15 hover:border-brand-700 hover:bg-brand-700',
    secondary:
      'border border-slate-200 bg-white text-slate-600 hover:border-slate-300 hover:bg-slate-50 hover:text-slate-800',
    ghost:
      'border border-transparent bg-transparent text-slate-500 hover:bg-slate-100 hover:text-slate-800',
    toolbar:
      'border border-transparent bg-transparent text-slate-600 hover:bg-slate-100 hover:text-slate-900',
    danger:
      'border border-red-200 bg-red-50 text-red-600 hover:border-red-300 hover:bg-red-100',
  }[props.variant],
])
</script>

<template>
  <button
    :type="type"
    :class="classes"
    :disabled="disabled || loading"
    :aria-busy="loading"
  >
    <LoaderCircle v-if="loading" :size="16" class="animate-spin" />
    <slot name="icon" />
    <slot />
  </button>
</template>
