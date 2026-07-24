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
import UiButton from '@/components/ui/UiButton.vue'
import UiPopover from '@/components/ui/UiPopover.vue'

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
    <UiButton
      variant="toolbar"
      :aria-label="leftCollapsed ? '展开布局和素材面板' : '收起布局和素材面板'"
      :title="leftCollapsed ? '展开布局和素材面板' : '收起布局和素材面板'"
      @click="emit('toggleLeft')"
    >
      <PanelLeftOpen v-if="leftCollapsed" :size="18" />
      <PanelLeftClose v-else :size="18" />
      <span class="hidden text-xs sm:inline">布局</span>
    </UiButton>

    <div class="mr-auto flex min-w-0 items-center gap-3">
      <div class="grid h-9 w-9 shrink-0 place-items-center rounded-xl bg-gradient-to-br from-brand-500 to-sky-600 text-sm font-700 text-white shadow-sm shadow-brand-500/25">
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
      <UiButton
        variant="toolbar"
        @click="textDialogOpen = true"
      >
        <Type :size="17" />
        <span>文字</span>
      </UiButton>
      <UiPopover v-model:open="shapeMenuOpen">
        <template #trigger>
          <UiButton variant="toolbar">
            <Shapes :size="17" />
            <span>形状</span>
            <ChevronDown :size="14" class="text-slate-400" />
          </UiButton>
        </template>
            <p class="mb-1 mt-0 px-2 py-1 text-xs font-600 text-slate-400">
              选择形状
            </p>
            <UiButton
              variant="ghost"
              block
              class="justify-start"
              @click="addShape('rectangle')"
            >
              <Square :size="17" />
              方框
            </UiButton>
            <UiButton
              variant="ghost"
              block
              class="justify-start"
              @click="addShape('circle')"
            >
              <Circle :size="17" />
              圆形
            </UiButton>
            <UiButton
              variant="ghost"
              block
              class="justify-start"
              @click="addShape('arrow')"
            >
              <MoveRight :size="17" />
              箭头
            </UiButton>
      </UiPopover>
      <UiButton
        variant="ghost"
        class="hover:bg-red-50 hover:text-red-600"
        @click="requestClearCanvas"
      >
        <Trash2 :size="17" />
        <span>清空</span>
      </UiButton>
    </div>

    <div class="flex gap-1">
      <UiButton
        variant="primary"
        :disabled="isExporting"
        @click="exportImage('image/png')"
      >
        <Download :size="16" />
        {{ isExporting ? '导出中' : '导出 PNG' }}
      </UiButton>
      <UiButton
        variant="secondary"
        size="sm"
        :disabled="isExporting"
        aria-label="导出 JPG"
        @click="exportImage('image/jpeg')"
      >
        JPG
      </UiButton>
    </div>

    <UiButton
      variant="toolbar"
      :aria-label="rightCollapsed ? '展开画布设置面板' : '收起画布设置面板'"
      :title="rightCollapsed ? '展开画布设置面板' : '收起画布设置面板'"
      @click="emit('toggleRight')"
    >
      <span class="hidden text-xs sm:inline">设置</span>
      <PanelRightOpen v-if="rightCollapsed" :size="18" />
      <PanelRightClose v-else :size="18" />
    </UiButton>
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
