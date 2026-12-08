<script setup lang="ts">
import { computed, ref } from 'vue'
import { Circle, MoveRight, Shuffle, Square, Trash2, Type } from '@lucide/vue'
import { toast } from 'vue-sonner'

import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import TextInputDialog from '@/components/ui/TextInputDialog.vue'
import { imageResourceCache, releaseImageAssets } from '@/core/imageProcessor'
import { useEditorStore } from '@/store/editor'

const editor = useEditorStore()
const textDialogOpen = ref(false)
const clearDialogOpen = ref(false)
const imageCount = computed(() => editor.layers.filter((layer) => layer.type === 'image').length)
const shapes = [
  { id: 'arrow', label: '箭头', icon: MoveRight },
  { id: 'rectangle', label: '方框', icon: Square },
  { id: 'circle', label: '圆圈', icon: Circle },
] as const

function requestClear(): void {
  if (editor.assets.length || editor.layers.length) clearDialogOpen.value = true
  else toast.info('画布已经是空的')
}

function clearCanvas(): void {
  const removed = editor.clearProject()
  removed.forEach((asset) => imageResourceCache.delete(asset.url))
  releaseImageAssets(removed)
  toast.success('画布已清空')
}
</script>

<template>
  <div class="canvas-toolbar" role="group" aria-label="画布工具">
    <div class="annotation-tools">
      <button type="button" class="photo-button" aria-label="文字" title="文字" @click="textDialogOpen = true">
        <Type :size="17" /><span>文字</span>
      </button>
      <button v-for="shape of shapes" :key="shape.id" type="button" class="photo-button"
        :aria-label="shape.label" :title="shape.label" @click="editor.addShape(shape.id)">
        <component :is="shape.icon" :size="17" /><span>{{ shape.label }}</span>
      </button>
    </div>

    <div class="canvas-actions">
      <button type="button" class="photo-button outline" :disabled="imageCount < 2" aria-label="随机" title="随机"
        @click="editor.shuffleImages()">
        <Shuffle :size="17" /><span>随机</span>
      </button>
      <button type="button" class="photo-button danger" aria-label="清除" title="清除" @click="requestClear">
        <Trash2 :size="17" /><span>清除</span>
      </button>
    </div>

    <TextInputDialog v-model:open="textDialogOpen" @submit="editor.addText" />
    <ConfirmDialog v-model:open="clearDialogOpen" title="清除全部内容？"
      description="画布中的图片、文字和形状将被移除。布局与样式会保留。"
      confirm-label="确认清除" @confirm="clearCanvas" />
  </div>
</template>
