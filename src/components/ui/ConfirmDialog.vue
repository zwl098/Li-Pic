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

withDefaults(
  defineProps<{
    open: boolean
    title: string
    description: string
    confirmLabel?: string
  }>(),
  {
    confirmLabel: '确认',
  },
)

const emit = defineEmits<{
  'update:open': [value: boolean]
  confirm: []
}>()

function confirm(): void {
  emit('confirm')
  emit('update:open', false)
}
</script>

<template>
  <DialogRoot :open="open" @update:open="emit('update:open', $event)">
    <DialogPortal>
      <DialogOverlay class="fixed inset-0 z-80 bg-slate-950/45 backdrop-blur-sm" />
      <DialogContent
        class="fixed left-1/2 top-1/2 z-90 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 -translate-y-1/2 rounded-2xl border border-white/60 bg-white p-6 shadow-2xl outline-none"
      >
        <div class="flex items-start gap-4">
          <div class="min-w-0 flex-1">
            <DialogTitle class="m-0 text-lg font-700 text-slate-900">
              {{ title }}
            </DialogTitle>
            <DialogDescription class="mb-0 mt-2 text-sm leading-6 text-slate-500">
              {{ description }}
            </DialogDescription>
          </div>
          <DialogClose
            class="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="关闭"
          >
            <X :size="17" />
          </DialogClose>
        </div>

        <div class="mt-6 flex justify-end gap-3">
          <DialogClose
            class="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-600 text-slate-600 transition hover:bg-slate-50"
          >
            取消
          </DialogClose>
          <button
            type="button"
            class="rounded-xl bg-red-500 px-4 py-2 text-sm font-600 text-white shadow-sm transition hover:bg-red-600 focus:outline-none focus:ring-3 focus:ring-red-500/25"
            @click="confirm"
          >
            {{ confirmLabel }}
          </button>
        </div>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
