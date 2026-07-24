<script setup lang="ts">
import { ref, watch } from 'vue'
import { Type } from '@lucide/vue'

import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'
import UiInput from '@/components/ui/UiInput.vue'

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
  <UiDialog
    :open="open"
    title="添加文字"
    description="输入要展示在画布上的文字内容。"
    @update:open="emit('update:open', $event)"
  >
    <template #icon>
      <div class="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-brand-50 text-brand-600">
        <Type :size="18" />
      </div>
    </template>

    <form @submit.prevent="submit">
      <UiInput
        v-model="text"
        maxlength="100"
        placeholder="例如：记录美好生活"
        autofocus
      />
    </form>

    <template #footer>
      <UiButton @click="emit('update:open', false)">取消</UiButton>
      <UiButton
        variant="primary"
        :disabled="!text.trim()"
        @click="submit"
      >
        添加到画布
      </UiButton>
    </template>
  </UiDialog>
</template>
