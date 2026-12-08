<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import { ChevronLeft, ChevronRight, Grid2X2, SlidersHorizontal } from '@lucide/vue'
import 'vue-sonner/style.css'
import { Toaster, toast } from 'vue-sonner'

import CustomLayoutEditor from '@/components/CustomLayoutEditor.vue'
import EditorCanvas from '@/components/EditorCanvas.vue'
import SettingPanel from '@/components/SettingPanel.vue'
import TemplatePanel from '@/components/TemplatePanel.vue'
import Toolbar from '@/components/Toolbar.vue'
import UploadPanel from '@/components/UploadPanel.vue'
import { imageResourceCache, processImageFiles, releaseImageAssets } from '@/core/imageProcessor'
import { useEditorStore } from '@/store/editor'

const editor = useEditorStore()
const leftCollapsed = ref(false)
const rightCollapsed = ref(false)
const isMobile = ref(false)
const layoutEditorOpen = ref(false)
const assetLibraryOpen = ref(false)
const pageDragging = ref(false)
let dragDepth = 0
let importQueue = Promise.resolve()
let mobileMedia: MediaQueryList | undefined

function importImages(files: File[]): void {
  if (!files.length || layoutEditorOpen.value) return
  importQueue = importQueue.then(async () => {
    try {
      editor.importAssets(await processImageFiles(files))
      closeMobilePanels()
    } catch (error) {
      toast.error(error instanceof Error ? error.message : '图片读取失败')
    }
  })
}

function onPaste(event: ClipboardEvent): void {
  const target = event.target as HTMLElement | null
  if (layoutEditorOpen.value || target?.closest('input, textarea, select, [contenteditable], [role="dialog"]')) return
  const files = Array.from(event.clipboardData?.items ?? [])
    .filter((item) => item.kind === 'file' && item.type.startsWith('image/'))
    .flatMap((item) => { const file = item.getAsFile(); return file ? [file] : [] })
  if (!files.length) return
  event.preventDefault()
  importImages(files)
}

function onPageDragEnter(event: DragEvent): void {
  if (layoutEditorOpen.value || !event.dataTransfer?.types.includes('Files')) return
  event.preventDefault()
  dragDepth++
  pageDragging.value = true
}

function onPageDragOver(event: DragEvent): void {
  if (!event.dataTransfer?.types.includes('Files')) return
  event.preventDefault()
  event.dataTransfer.dropEffect = 'copy'
}

function resetPageDrag(): void {
  dragDepth = 0
  pageDragging.value = false
}

function onPageDragLeave(): void {
  dragDepth = Math.max(0, dragDepth - 1)
  if (!dragDepth) pageDragging.value = false
}

function onPageDrop(event: DragEvent): void {
  resetPageDrag()
  const files = Array.from(event.dataTransfer?.files ?? []).filter((file) => file.type.startsWith('image/'))
  if (!files.length) return
  event.preventDefault()
  importImages(files)
}

function syncViewport(event: MediaQueryListEvent | MediaQueryList): void {
  isMobile.value = event.matches
  leftCollapsed.value = event.matches
  rightCollapsed.value = event.matches
}

function togglePanel(side: 'left' | 'right'): void {
  const panel = side === 'left' ? leftCollapsed : rightCollapsed
  if (isMobile.value && panel.value) {
    const otherPanel = side === 'left' ? rightCollapsed : leftCollapsed
    otherPanel.value = true
  }
  panel.value = !panel.value
}

function closeMobilePanels(): void {
  if (!isMobile.value) return
  leftCollapsed.value = true
  rightCollapsed.value = true
}

function syncRoute(): void {
  layoutEditorOpen.value = window.location.hash === '#layout-editor'
  document.title = layoutEditorOpen.value ? 'Li Pic - 自定义布局编辑器' : 'Li Pic - 在线图片拼接'
}

function openLayoutEditor(): void {
  closeMobilePanels()
  window.location.hash = 'layout-editor'
}

function closeLayoutEditor(): void {
  window.history.replaceState(window.history.state, '', window.location.pathname + window.location.search)
  syncRoute()
}

onMounted(() => {
  mobileMedia = window.matchMedia('(max-width: 900px)')
  syncViewport(mobileMedia)
  syncRoute()
  window.addEventListener('hashchange', syncRoute)
  window.addEventListener('paste', onPaste)
  window.addEventListener('drop', resetPageDrag, true)
  window.addEventListener('dragend', resetPageDrag)
  mobileMedia.addEventListener('change', syncViewport)
})

onBeforeUnmount(() => {
  mobileMedia?.removeEventListener('change', syncViewport)
  window.removeEventListener('hashchange', syncRoute)
  window.removeEventListener('paste', onPaste)
  window.removeEventListener('drop', resetPageDrag, true)
  window.removeEventListener('dragend', resetPageDrag)
  const background = editor.canvas.backgroundImage
  releaseImageAssets(background ? [...editor.assets, background] : editor.assets)
  imageResourceCache.clear()
})
</script>

<template>
  <div class="photo-app" @dragenter="onPageDragEnter" @dragover="onPageDragOver"
    @dragleave="onPageDragLeave" @drop="onPageDrop">
    <div v-if="pageDragging" class="page-drop-overlay" aria-live="polite">松开即可导入图片</div>
    <header class="photo-nav">
      <button v-if="!layoutEditorOpen" type="button" class="mobile-toggle" aria-label="布局和素材"
        aria-controls="left-panel" :aria-expanded="!leftCollapsed" @click="togglePanel('left')">
        <Grid2X2 :size="21" />
      </button>
      <h1 class="photo-brand">
        <span class="brand-mark" aria-hidden="true">LP</span>
        Li Pic<span class="brand-description">{{ layoutEditorOpen ? ' - 自定义布局编辑器' : ' - 在线图片拼接' }}</span>
      </h1>
      <button v-if="!layoutEditorOpen" type="button" class="mobile-toggle" aria-label="样式和导出"
        aria-controls="right-panel" :aria-expanded="!rightCollapsed" @click="togglePanel('right')">
        <SlidersHorizontal :size="21" />
      </button>
      <button v-else type="button" class="photo-button return-button" @click="closeLayoutEditor">返回拼图</button>
    </header>

    <CustomLayoutEditor v-if="layoutEditorOpen" @apply="closeLayoutEditor" />

    <div v-show="!layoutEditorOpen" class="photo-workspace"
      :class="{ 'left-closed': leftCollapsed, 'right-closed': rightCollapsed }"
      @keydown.esc="closeMobilePanels">
      <aside id="left-panel" class="photo-sidebar layout-sidebar" :inert="leftCollapsed" aria-label="布局和素材">
        <div class="layout-heading">
          <h2>布局选择</h2>
          <button type="button" class="asset-toggle" aria-controls="asset-library"
            :aria-expanded="assetLibraryOpen" @click="assetLibraryOpen = !assetLibraryOpen">
            素材 <span v-if="editor.assets.length">{{ editor.assets.length }} 张</span>
          </button>
        </div>
        <div v-show="assetLibraryOpen" id="asset-library" class="asset-library">
          <UploadPanel @select="closeMobilePanels" />
        </div>
        <TemplatePanel @custom="openLayoutEditor" @select="closeMobilePanels" />
      </aside>

      <main class="photo-center" :inert="isMobile && (!leftCollapsed || !rightCollapsed)" aria-label="拼图编辑器">
        <button type="button" class="desktop-toggle toggle-left" :aria-expanded="!leftCollapsed"
          aria-controls="left-panel" :aria-label="leftCollapsed ? '展开左侧栏' : '收起左侧栏'" @click="togglePanel('left')">
          <ChevronRight v-if="leftCollapsed" :size="13" /><ChevronLeft v-else :size="13" />
        </button>
        <Toolbar class="canvas-tools" />
        <EditorCanvas />
        <button type="button" class="desktop-toggle toggle-right" :aria-expanded="!rightCollapsed"
          aria-controls="right-panel" :aria-label="rightCollapsed ? '展开右侧栏' : '收起右侧栏'" @click="togglePanel('right')">
          <ChevronLeft v-if="rightCollapsed" :size="13" /><ChevronRight v-else :size="13" />
        </button>
      </main>

      <aside id="right-panel" class="photo-sidebar settings-sidebar" :inert="rightCollapsed" aria-label="样式和导出">
        <SettingPanel />
      </aside>

      <button v-if="isMobile && (!leftCollapsed || !rightCollapsed)" type="button" class="drawer-backdrop"
        aria-label="关闭侧边栏" @click="closeMobilePanels"></button>
    </div>

    <Toaster position="top-center" close-button :toast-options="{ duration: 2400 }" />
  </div>
</template>
