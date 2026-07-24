<script setup lang="ts">
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue'

import { renderScene } from '@/core/canvasRender'
import { imageResourceCache } from '@/core/imageProcessor'
import { getAspectRatio } from '@/core/layout'
import { useEditorStore } from '@/store/editor'

const editor = useEditorStore()
const stage = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const displayWidth = ref(1)
const displayHeight = ref(1)
const renderError = ref('')
const aspectRatio = computed(() => getAspectRatio(editor.canvas.ratioId))

let resizeObserver: ResizeObserver | undefined
let rendering = false
let renderRequested = false

function resizeCanvas(): void {
  if (!stage.value) return

  const bounds = stage.value.getBoundingClientRect()
  const availableWidth = Math.max(1, bounds.width - 48)
  const availableHeight = Math.max(1, bounds.height - 48)
  const containerRatio = availableWidth / availableHeight

  if (containerRatio > aspectRatio.value) {
    displayHeight.value = availableHeight
    displayWidth.value = availableHeight * aspectRatio.value
  } else {
    displayWidth.value = availableWidth
    displayHeight.value = availableWidth / aspectRatio.value
  }
  requestRender()
}

async function requestRender(): Promise<void> {
  renderRequested = true
  if (rendering) return

  rendering = true
  await nextTick()
  while (renderRequested) {
    renderRequested = false
    if (!canvas.value) continue

    try {
      renderError.value = ''
      await renderScene(
        canvas.value,
        editor.scene,
        {
          width: displayWidth.value,
          height: displayHeight.value,
          pixelRatio: Math.min(window.devicePixelRatio || 1, 2),
        },
        imageResourceCache,
      )
    } catch (error) {
      renderError.value = error instanceof Error ? error.message : '画布渲染失败'
    }
  }
  rendering = false
}

watch(
  () => editor.scene,
  () => {
    resizeCanvas()
  },
  { deep: true },
)

onMounted(() => {
  resizeObserver = new ResizeObserver(resizeCanvas)
  if (stage.value) resizeObserver.observe(stage.value)
  resizeCanvas()
})

onBeforeUnmount(() => resizeObserver?.disconnect())
</script>

<template>
  <main
    ref="stage"
    class="relative grid min-h-80 min-w-0 place-items-center overflow-hidden bg-slate-100"
    aria-label="编辑画布区域"
  >
    <div
      class="relative overflow-hidden shadow-xl ring-1 ring-black/5"
      :style="{
        width: `${displayWidth}px`,
        height: `${displayHeight}px`,
      }"
    >
      <canvas
        ref="canvas"
        class="block h-full w-full"
        role="img"
        aria-label="当前拼图画布"
      />
    </div>

    <p
      v-if="editor.assets.length === 0"
      class="pointer-events-none absolute bottom-4 left-1/2 m-0 -translate-x-1/2 rounded-full bg-white/90 px-3 py-1.5 text-center text-xs text-slate-500 shadow-sm"
    >
      从左侧上传图片开始创作
    </p>
    <p
      v-if="renderError"
      class="absolute left-1/2 top-4 m-0 -translate-x-1/2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600"
    >
      {{ renderError }}
    </p>
  </main>
</template>
