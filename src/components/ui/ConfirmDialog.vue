<script setup lang="ts">
import UiButton from '@/components/ui/UiButton.vue'
import UiDialog from '@/components/ui/UiDialog.vue'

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
  <UiDialog
    :open="open"
    :title="title"
    :description="description"
    @update:open="emit('update:open', $event)"
  >
    <template #footer>
      <UiButton @click="emit('update:open', false)">取消</UiButton>
      <UiButton variant="danger" @click="confirm">
        {{ confirmLabel }}
      </UiButton>
    </template>
  </UiDialog>
</template>
