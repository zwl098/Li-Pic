<script setup lang="ts">
import { ref } from 'vue'
import { Images, LoaderCircle, UploadCloud } from '@lucide/vue'

import {
  ASSET_DRAG_TYPE,
  processImageFiles,
} from '@/core/imageProcessor'
import { useEditorStore } from '@/store/editor'

const editor = useEditorStore()
const emit = defineEmits<{ select: [] }>()
const input = ref<HTMLInputElement | null>(null)
const isDragging = ref(false)
const isLoading = ref(false)
const errorMessage = ref('')

async function addFiles(files: Iterable<File>): Promise<void> {
  const candidates = [...files]
  if (candidates.length === 0) return

  isLoading.value = true
  errorMessage.value = ''
  try {
    editor.importAssets(await processImageFiles(candidates))
  } catch (error) {
    errorMessage.value = error instanceof Error ? error.message : '图片读取失败'
  } finally {
    isLoading.value = false
  }
}

function onInput(event: Event): void {
  const target = event.target as HTMLInputElement
  if (target.files) void addFiles(target.files)
  target.value = ''
}

function onDrop(event: DragEvent): void {
  isDragging.value = false
  if (event.dataTransfer?.files) void addFiles(event.dataTransfer.files)
}

function onAssetDragStart(event: DragEvent, assetId: string): void {
  if (!event.dataTransfer) return
  event.dataTransfer.effectAllowed = 'copy'
  event.dataTransfer.setData(ASSET_DRAG_TYPE, assetId)
  event.dataTransfer.setData('text/plain', assetId)
}

function useAsset(assetId: string): void {
  const current = editor.layers.find((layer) => layer.id === editor.selectedLayerId)
  const next = editor.selectedTemplate.slots.find((slot) =>
    !editor.layers.some((layer) => layer.type === 'image' && layer.slotId === slot.id),
  )
  const slot = current?.type === 'image' ? current.slotId : next?.id ?? editor.selectedTemplate.slots[0]?.id
  if (slot) {
    editor.assignAssetToSlot(assetId, slot)
    emit('select')
  }
}
</script>

<template>
  <section aria-label="我的图片">

    <button
      type="button"
      class="group mt-3 w-full rounded-xl border border-dashed px-3 py-5 text-center outline-none transition focus:ring-3 focus:ring-brand-500/12"
      :class="
        isDragging
          ? 'border-brand-400 bg-brand-50 text-brand-700'
          : 'border-slate-300 bg-slate-50/70 text-slate-500 hover:border-brand-300 hover:bg-brand-50/40'
      "
      :disabled="isLoading"
      @click="input?.click()"
      @dragenter.prevent="isDragging = true"
      @dragover.prevent="isDragging = true"
      @dragleave.prevent="isDragging = false"
      @drop.prevent.stop="onDrop"
    >
      <span class="mx-auto grid h-9 w-9 place-items-center rounded-lg bg-white text-slate-400 shadow-sm transition group-hover:text-brand-600">
        <LoaderCircle v-if="isLoading" :size="19" class="animate-spin" />
        <UploadCloud v-else :size="19" />
      </span>
      <span class="mt-1 block text-sm font-500">
        {{ isLoading ? '正在读取图片' : '上传或拖入图片' }}
      </span>
      <span class="mt-1 block text-xs text-slate-400">支持批量选择与拖放</span>
    </button>

    <input
      ref="input"
      class="hidden"
      type="file"
      accept="image/*"
      multiple
      @change="onInput"
    />

    <p v-if="errorMessage" class="mb-0 mt-2 text-xs text-red-500">
      {{ errorMessage }}
    </p>

    <div v-if="editor.assets.length" class="mt-4">
      <div class="mb-2 flex items-center justify-between">
        <span class="flex items-center gap-1.5 text-xs font-600 text-slate-500">
          <Images :size="14" />
          素材
        </span>
        <span class="text-xs tabular-nums text-slate-400">
          {{ editor.assets.length }} 张
        </span>
      </div>
      <div class="grid grid-cols-3 gap-2">
      <button
        v-for="asset in editor.assets"
        :key="asset.id"
        type="button"
        class="aspect-square cursor-grab overflow-hidden rounded-lg border border-slate-200 bg-slate-100 p-0 outline-none transition hover:border-brand-400 hover:ring-2 hover:ring-brand-500/10 active:cursor-grabbing"
        :title="asset.name"
        :aria-label="'使用 ' + asset.name"
        draggable="true"
        @click="useAsset(asset.id)"
        @dragstart="onAssetDragStart($event, asset.id)"
      >
        <img
          :src="asset.url"
          :alt="asset.name"
          class="pointer-events-none h-full w-full object-cover"
          draggable="false"
        />
      </button>
      </div>
    </div>
  </section>
</template>
