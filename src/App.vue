<script setup lang="ts">
import { onBeforeUnmount, onMounted, ref } from 'vue'
import 'vue-sonner/style.css'
import { Toaster } from 'vue-sonner'

import EditorCanvas from '@/components/EditorCanvas.vue'
import SettingPanel from '@/components/SettingPanel.vue'
import TemplatePanel from '@/components/TemplatePanel.vue'
import Toolbar from '@/components/Toolbar.vue'
import UploadPanel from '@/components/UploadPanel.vue'
import {
  imageResourceCache,
  releaseImageAssets,
} from '@/core/imageProcessor'
import { useEditorStore } from '@/store/editor'

const editor = useEditorStore()
const leftCollapsed = ref(false)
const rightCollapsed = ref(false)
const isMobile = ref(false)
let mobileMedia: MediaQueryList | undefined

function syncViewport(event: MediaQueryListEvent | MediaQueryList): void {
  isMobile.value = event.matches
  leftCollapsed.value = event.matches
  rightCollapsed.value = event.matches
}

function toggleLeftPanel(): void {
  if (isMobile.value && leftCollapsed.value) rightCollapsed.value = true
  leftCollapsed.value = !leftCollapsed.value
}

function toggleRightPanel(): void {
  if (isMobile.value && rightCollapsed.value) leftCollapsed.value = true
  rightCollapsed.value = !rightCollapsed.value
}

function closeMobilePanels(): void {
  if (!isMobile.value) return
  leftCollapsed.value = true
  rightCollapsed.value = true
}

onMounted(() => {
  mobileMedia = window.matchMedia('(max-width: 900px)')
  syncViewport(mobileMedia)
  mobileMedia.addEventListener('change', syncViewport)
})

onBeforeUnmount(() => {
  mobileMedia?.removeEventListener('change', syncViewport)
  releaseImageAssets(editor.assets)
  imageResourceCache.clear()
})
</script>

<template>
  <div class="h-full min-h-0 bg-slate-100">
    <Toolbar
      :left-collapsed="leftCollapsed"
      :right-collapsed="rightCollapsed"
      @toggle-left="toggleLeftPanel"
      @toggle-right="toggleRightPanel"
    />

    <div
      class="editor-layout"
      :style="{
        '--left-width': leftCollapsed ? '0px' : '320px',
        '--right-width': rightCollapsed ? '0px' : '280px',
      }"
    >
      <aside
        class="left-panel border-r border-slate-200 bg-white/98 p-4"
        :class="{ 'is-collapsed': leftCollapsed }"
      >
        <TemplatePanel />
        <UploadPanel />
      </aside>

      <EditorCanvas class="canvas-panel" />

      <SettingPanel
        class="right-panel border-l border-slate-200 bg-white/98 p-4"
        :class="{ 'is-collapsed': rightCollapsed }"
      />

      <button
        v-if="isMobile && (!leftCollapsed || !rightCollapsed)"
        type="button"
        class="drawer-backdrop"
        aria-label="关闭侧边面板"
        @click="closeMobilePanels"
      ></button>
    </div>

    <Toaster
      position="top-center"
      close-button
      :toast-options="{ duration: 2400 }"
    />
  </div>
</template>

<style scoped>
.editor-layout {
  --left-width: 320px;
  --right-width: 280px;
  position: relative;
  display: grid;
  grid-template-columns: var(--left-width) minmax(0, 1fr) var(--right-width);
  grid-template-areas: "left canvas right";
  height: calc(100dvh - 4rem);
  transition: grid-template-columns 220ms ease;
}

.left-panel {
  grid-area: left;
  min-height: 0;
  min-width: 0;
  overflow: hidden auto;
  transition:
    opacity 160ms ease,
    padding 220ms ease;
}

.canvas-panel {
  grid-area: canvas;
}

.right-panel {
  grid-area: right;
  min-height: 0;
  min-width: 0;
  overflow: hidden auto;
  transition:
    opacity 160ms ease,
    padding 220ms ease;
}

.left-panel.is-collapsed,
.right-panel.is-collapsed {
  pointer-events: none;
  padding-right: 0;
  padding-left: 0;
  opacity: 0;
}

.drawer-backdrop {
  display: none;
}

@media (max-width: 900px) {
  .editor-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas: "canvas";
    height: calc(100dvh - 4rem);
  }

  .canvas-panel {
    height: 100%;
  }

  .left-panel,
  .right-panel {
    position: fixed;
    z-index: 35;
    top: 4rem;
    bottom: 0;
    width: min(86vw, 320px);
    overflow: hidden auto;
    border: 0;
    opacity: 1;
    transition: transform 220ms ease;
  }

  .left-panel {
    left: 0;
    transform: translateX(0);
    box-shadow: 10px 0 30px rgb(15 23 42 / 16%);
  }

  .right-panel {
    right: 0;
    transform: translateX(0);
    box-shadow: -10px 0 30px rgb(15 23 42 / 16%);
  }

  .left-panel.is-collapsed {
    padding: 1rem;
    transform: translateX(-105%);
  }

  .right-panel.is-collapsed {
    padding: 1.25rem;
    transform: translateX(105%);
  }

  .drawer-backdrop {
    position: fixed;
    z-index: 30;
    inset: 4rem 0 0;
    display: block;
    border: 0;
    background: rgb(15 23 42 / 38%);
  }
}
</style>
