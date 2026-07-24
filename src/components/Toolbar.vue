<script setup lang="ts">
import { ref } from 'vue'

import { createExportBlob, downloadBlob } from '@/core/export'
import {
  imageResourceCache,
  releaseImageAssets,
} from '@/core/imageProcessor'
import { useEditorStore } from '@/store/editor'
import type { ExportFormat } from '@/types/editor'

const editor = useEditorStore()
const isExporting = ref(false)
const message = ref('')

async function exportImage(format: ExportFormat): Promise<void> {
  isExporting.value = true
  message.value = ''
  try {
    const blob = await createExportBlob(editor.scene, imageResourceCache, {
      format,
      maxEdge: 3000,
    })
    downloadBlob(blob)
    message.value = '导出完成'
  } catch (error) {
    message.value = error instanceof Error ? error.message : '导出失败'
  } finally {
    isExporting.value = false
  }
}

function clearCanvas(): void {
  if (editor.assets.length > 0 && !window.confirm('确定清空全部图片吗？')) return
  const removedAssets = editor.clearProject()
  removedAssets.forEach((asset) => imageResourceCache.delete(asset.url))
  releaseImageAssets(removedAssets)
  message.value = ''
}
</script>

<template>
  <header class="flex h-16 items-center gap-3 border-b border-slate-200 bg-white px-4 lg:px-6">
    <div class="mr-auto flex min-w-0 items-center gap-3">
      <div class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-brand-600 text-sm font-700 text-white">
        LP
      </div>
      <div class="min-w-0">
        <h1 class="m-0 truncate text-sm font-700 text-slate-900 sm:text-base">
          Li Pic
        </h1>
        <p class="m-0 hidden text-xs text-slate-400 sm:block">在线图片拼接编辑器</p>
      </div>
    </div>

    <div class="hidden items-center gap-2 md:flex">
      <button type="button" class="icon-button" disabled title="将在下一阶段实现">
        添加文字
      </button>
      <button type="button" class="icon-button" disabled title="将在下一阶段实现">
        添加形状
      </button>
      <button type="button" class="icon-button" @click="clearCanvas">清空</button>
    </div>

    <span v-if="message" class="hidden text-xs text-slate-500 lg:inline">
      {{ message }}
    </span>

    <div class="flex overflow-hidden rounded-lg border border-brand-600">
      <button
        type="button"
        class="bg-brand-600 px-3 py-2 text-xs font-600 text-white transition hover:bg-brand-700 disabled:opacity-50 sm:text-sm"
        :disabled="isExporting"
        @click="exportImage('image/png')"
      >
        {{ isExporting ? '导出中' : '导出 PNG' }}
      </button>
      <button
        type="button"
        class="border-l border-brand-500 bg-brand-600 px-3 py-2 text-xs font-600 text-white transition hover:bg-brand-700 disabled:opacity-50"
        :disabled="isExporting"
        aria-label="导出 JPG"
        @click="exportImage('image/jpeg')"
      >
        JPG
      </button>
    </div>
  </header>
</template>
