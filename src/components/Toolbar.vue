<script setup lang="ts">
import { ref } from 'vue'
import {
  ChevronDown,
  Circle,
  Download,
  MoveRight,
  PanelLeftClose,
  PanelLeftOpen,
  PanelRightClose,
  PanelRightOpen,
  Shapes,
  Square,
  Trash2,
  Type,
} from '@lucide/vue'
import {
  PopoverContent,
  PopoverPortal,
  PopoverRoot,
  PopoverTrigger,
} from 'reka-ui'
import { toast } from 'vue-sonner'

import { createExportBlob, downloadBlob } from '@/core/export'
import {
  imageResourceCache,
  releaseImageAssets,
} from '@/core/imageProcessor'
import { useEditorStore } from '@/store/editor'
import type { ExportFormat, ShapeLayer } from '@/types/editor'
import ConfirmDialog from '@/components/ui/ConfirmDialog.vue'
import TextInputDialog from '@/components/ui/TextInputDialog.vue'

defineProps<{
  leftCollapsed: boolean
  rightCollapsed: boolean
}>()

const emit = defineEmits<{
  toggleLeft: []
  toggleRight: []
}>()

const editor = useEditorStore()
const isExporting = ref(false)
const shapeMenuOpen = ref(false)
const textDialogOpen = ref(false)
const clearDialogOpen = ref(false)

async function exportImage(format: ExportFormat): Promise<void> {
  isExporting.value = true
  try {
    const blob = await createExportBlob(editor.scene, imageResourceCache, {
      format,
      maxEdge: 3000,
    })
    downloadBlob(blob)
    toast.success('图片导出完成')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '导出失败')
  } finally {
    isExporting.value = false
  }
}

function requestClearCanvas(): void {
  if (editor.assets.length === 0 && editor.layers.length === 0) {
    toast.info('画布已经是空的')
    return
  }
  clearDialogOpen.value = true
}

function clearCanvas(): void {
  const removedAssets = editor.clearProject()
  removedAssets.forEach((asset) => imageResourceCache.delete(asset.url))
  releaseImageAssets(removedAssets)
  toast.success('画布已清空')
}

function addText(text: string): void {
  editor.addText(text)
}

function addShape(shape: ShapeLayer['shape']): void {
  editor.addShape(shape)
  shapeMenuOpen.value = false
}
</script>

<template>
  <header class="flex h-16 items-center gap-2 border-b border-slate-200/80 bg-white/95 px-3 backdrop-blur lg:gap-3 lg:px-5">
    <button
      type="button"
      class="icon-button h-9 gap-1.5 border-transparent px-2.5 hover:bg-slate-100"
      :aria-label="leftCollapsed ? '展开布局和素材面板' : '收起布局和素材面板'"
      :title="leftCollapsed ? '展开布局和素材面板' : '收起布局和素材面板'"
      @click="emit('toggleLeft')"
    >
      <PanelLeftOpen v-if="leftCollapsed" :size="18" />
      <PanelLeftClose v-else :size="18" />
      <span class="hidden text-xs sm:inline">布局</span>
    </button>

    <div class="mr-auto flex min-w-0 items-center gap-3">
      <div class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-violet-600 text-sm font-700 text-white shadow-sm shadow-brand-500/25">
        LP
      </div>
      <div class="hidden min-w-0 sm:block">
        <h1 class="m-0 truncate text-sm font-700 text-slate-900 sm:text-base">
          Li Pic
        </h1>
        <p class="m-0 hidden text-xs text-slate-400 sm:block">在线图片拼接编辑器</p>
      </div>
    </div>

    <div class="hidden items-center gap-2 md:flex">
      <button
        type="button"
        class="icon-button gap-2 border-transparent hover:bg-slate-100"
        @click="textDialogOpen = true"
      >
        <Type :size="17" />
        <span>文字</span>
      </button>
      <PopoverRoot v-model:open="shapeMenuOpen">
        <PopoverTrigger as-child>
          <button
            type="button"
            class="icon-button gap-2 border-transparent hover:bg-slate-100"
          >
            <Shapes :size="17" />
            <span>形状</span>
            <ChevronDown :size="14" class="text-slate-400" />
          </button>
        </PopoverTrigger>
        <PopoverPortal>
          <PopoverContent
            side="bottom"
            align="center"
            :side-offset="10"
            class="z-70 w-44 rounded-2xl border border-slate-200 bg-white p-2 shadow-xl outline-none"
          >
            <p class="mb-1 mt-0 px-2 py-1 text-xs font-600 text-slate-400">
              选择形状
            </p>
            <button
              type="button"
              class="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-600 transition hover:bg-brand-50 hover:text-brand-700"
              @click="addShape('rectangle')"
            >
              <Square :size="17" />
              方框
            </button>
            <button
              type="button"
              class="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-600 transition hover:bg-brand-50 hover:text-brand-700"
              @click="addShape('circle')"
            >
              <Circle :size="17" />
              圆形
            </button>
            <button
              type="button"
              class="flex w-full items-center gap-3 rounded-xl px-3 py-2 text-sm text-slate-600 transition hover:bg-brand-50 hover:text-brand-700"
              @click="addShape('arrow')"
            >
              <MoveRight :size="17" />
              箭头
            </button>
          </PopoverContent>
        </PopoverPortal>
      </PopoverRoot>
      <button
        type="button"
        class="icon-button gap-2 border-transparent text-slate-500 hover:bg-red-50 hover:text-red-600"
        @click="requestClearCanvas"
      >
        <Trash2 :size="17" />
        <span>清空</span>
      </button>
    </div>

    <button
      type="button"
      class="icon-button h-9 gap-1.5 border-transparent px-2.5 hover:bg-slate-100"
      :aria-label="rightCollapsed ? '展开画布设置面板' : '收起画布设置面板'"
      :title="rightCollapsed ? '展开画布设置面板' : '收起画布设置面板'"
      @click="emit('toggleRight')"
    >
      <span class="hidden text-xs sm:inline">设置</span>
      <PanelRightOpen v-if="rightCollapsed" :size="18" />
      <PanelRightClose v-else :size="18" />
    </button>

    <div class="flex overflow-hidden rounded-xl bg-brand-600 shadow-sm shadow-brand-600/20">
      <button
        type="button"
        class="flex items-center gap-2 bg-brand-600 px-3 py-2 text-xs font-600 text-white transition hover:bg-brand-700 disabled:opacity-50 sm:text-sm"
        :disabled="isExporting"
        @click="exportImage('image/png')"
      >
        <Download :size="16" />
        {{ isExporting ? '导出中' : '导出 PNG' }}
      </button>
      <button
        type="button"
        class="border-l border-white/20 bg-brand-600 px-3 py-2 text-xs font-600 text-white transition hover:bg-brand-700 disabled:opacity-50"
        :disabled="isExporting"
        aria-label="导出 JPG"
        @click="exportImage('image/jpeg')"
      >
        JPG
      </button>
    </div>
  </header>

  <TextInputDialog v-model:open="textDialogOpen" @submit="addText" />
  <ConfirmDialog
    v-model:open="clearDialogOpen"
    title="清空全部内容？"
    description="画布中的图片、文字和形状都会被删除，此操作无法撤销。"
    confirm-label="确认清空"
    @confirm="clearCanvas"
  />
</template>
