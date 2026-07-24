<script setup lang="ts">
const props = withDefaults(
  defineProps<{
    modelValue: string | number
    type?: 'text' | 'number'
    align?: 'left' | 'center'
  }>(),
  {
    type: 'text',
    align: 'left',
  },
)

const emit = defineEmits<{
  'update:modelValue': [value: string | number]
}>()

function onInput(event: Event): void {
  const value = (event.target as HTMLInputElement).value
  emit('update:modelValue', props.type === 'number' ? Number(value) : value)
}
</script>

<template>
  <input
    class="ui-control w-full px-3"
    :class="align === 'center' ? 'text-center' : 'text-left'"
    :type="type"
    :value="modelValue"
    @input="onInput"
  />
</template>
