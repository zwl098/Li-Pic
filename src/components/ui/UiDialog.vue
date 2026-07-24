<script setup lang="ts">
import { X } from '@lucide/vue'
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui'

defineProps<{
  open: boolean
  title: string
  description?: string
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
}>()
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open', $event)">
    <DialogPortal>
      <DialogOverlay
        class="fixed inset-0 z-80 bg-slate-950/35 backdrop-blur-[2px] data-[state=closed]:animate-fade-out data-[state=open]:animate-fade-in"
      />
      <DialogContent
        class="fixed left-1/2 top-1/2 z-90 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-xl border border-slate-200 bg-white p-5 shadow-[var(--ui-shadow-popover)] outline-none"
      >
        <div class="flex items-start gap-3">
          <slot name="icon" />
          <div class="min-w-0 flex-1">
            <DialogTitle class="m-0 text-base font-700 text-slate-900">
              {{ title }}
            </DialogTitle>
            <DialogDescription
              v-if="description"
              class="mb-0 mt-1.5 text-sm leading-6 text-slate-500"
            >
              {{ description }}
            </DialogDescription>
          </div>
          <DialogClose
            class="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 outline-none transition hover:bg-slate-100 hover:text-slate-700 focus:ring-3 focus:ring-brand-500/12"
            aria-label="关闭"
          >
            <X :size="16" />
          </DialogClose>
        </div>

        <div v-if="$slots.default" class="mt-5">
          <slot />
        </div>
        <div v-if="$slots.footer" class="mt-5 flex justify-end gap-2">
          <slot name="footer" />
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
