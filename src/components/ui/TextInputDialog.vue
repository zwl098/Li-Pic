<script setup lang="ts">
import { ref, watch } from 'vue'
import { Type, X } from '@lucide/vue'
import {
  DialogClose,
  DialogContent,
  DialogDescription,
  DialogOverlay,
  DialogPortal,
  DialogRoot,
  DialogTitle,
} from 'reka-ui'

const props = defineProps<{
  open: boolean
}>()

const emit = defineEmits<{
  'update:open': [value: boolean]
  submit: [text: string]
}>()

const text = ref('')

watch(
  () => props.open,
  (open) => {
    if (open) text.value = ''
  },
)

function submit(): void {
  const value = text.value.trim()
  if (!value) return
  emit('submit', value)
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
          <div class="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-brand-50 text-brand-600">
            <Type :size="20" />
          </div>
          <div class="min-w-0 flex-1">
            <DialogTitle class="m-0 text-lg font-700 text-slate-900">
              添加文字
            </DialogTitle>
            <DialogDescription class="mb-0 mt-1 text-sm text-slate-500">
              输入要展示在画布上的文字内容。
            </DialogDescription>
          </div>
          <DialogClose
            class="grid h-8 w-8 shrink-0 place-items-center rounded-lg text-slate-400 transition hover:bg-slate-100 hover:text-slate-700"
            aria-label="关闭"
          >
            <X :size="17" />
          </DialogClose>
        </div>

        <form class="mt-5" @submit.prevent="submit">
          <input
            v-model="text"
            class="w-full rounded-xl border border-slate-200 bg-slate-50 px-4 py-3 text-sm text-slate-900 outline-none transition placeholder:text-slate-400 focus:border-brand-500 focus:bg-white focus:ring-3 focus:ring-brand-500/15"
            type="text"
            maxlength="100"
            placeholder="例如：记录美好生活"
            autofocus
          />
          <div class="mt-5 flex justify-end gap-3">
            <DialogClose
              class="rounded-xl border border-slate-200 bg-white px-4 py-2 text-sm font-600 text-slate-600 transition hover:bg-slate-50"
            >
              取消
            </DialogClose>
            <button
              type="submit"
              class="rounded-xl bg-brand-600 px-4 py-2 text-sm font-600 text-white shadow-sm transition hover:bg-brand-700 disabled:cursor-not-allowed disabled:opacity-45"
              :disabled="!text.trim()"
            >
              添加到画布
            </button>
          </div>
        </form>
      </DialogContent>
    </DialogPortal>
  </DialogRoot>
</template>
