<script setup lang="ts">
import { onBeforeUnmount } from 'vue'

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

onBeforeUnmount(() => {
  releaseImageAssets(editor.assets)
  imageResourceCache.clear()
})
</script>

<template>
  <div class="h-full min-h-0 bg-slate-100">
    <Toolbar />

    <div class="editor-layout">
      <aside class="left-panel border-r border-slate-200 bg-white p-4">
        <TemplatePanel />
        <UploadPanel />
      </aside>

      <EditorCanvas class="canvas-panel" />

      <SettingPanel class="right-panel border-l border-slate-200 bg-white p-5" />
    </div>
  </div>
</template>

<style scoped>
.editor-layout {
  display: grid;
  grid-template-columns: 248px minmax(0, 1fr) 280px;
  grid-template-areas: "left canvas right";
  height: calc(100dvh - 4rem);
}

.left-panel {
  grid-area: left;
  min-height: 0;
  overflow-y: auto;
}

.canvas-panel {
  grid-area: canvas;
}

.right-panel {
  grid-area: right;
  min-height: 0;
  overflow-y: auto;
}

@media (max-width: 900px) {
  .editor-layout {
    grid-template-columns: minmax(0, 1fr);
    grid-template-areas:
      "canvas"
      "left"
      "right";
    height: auto;
  }

  .canvas-panel {
    height: min(70dvh, 640px);
  }

  .left-panel,
  .right-panel {
    border: 0;
    border-top: 1px solid #e2e8f0;
    overflow: visible;
  }
}
</style>
