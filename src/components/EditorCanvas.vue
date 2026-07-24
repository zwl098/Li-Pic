<script setup lang="ts">
import {
  computed,
  nextTick,
  onBeforeUnmount,
  onMounted,
  ref,
  watch,
} from 'vue'
import type { CSSProperties } from 'vue'
import { RotateCw } from '@lucide/vue'

import { renderScene } from '@/core/canvasRender'
import {
  ASSET_DRAG_TYPE,
  calculateCoverPlacement,
  constrainImageTransform,
  imageResourceCache,
  processImageFiles,
} from '@/core/imageProcessor'
import { getAspectRatio, resolveSlotRect } from '@/core/layout'
import { useEditorStore } from '@/store/editor'
import type {
  ImageLayer,
  PixelRect,
  ShapeLayer,
  TextLayer,
} from '@/types/editor'

const editor = useEditorStore()
const stage = ref<HTMLElement | null>(null)
const canvas = ref<HTMLCanvasElement | null>(null)
const slotFileInput = ref<HTMLInputElement | null>(null)
const displayWidth = ref(1)
const displayHeight = ref(1)
const renderError = ref('')
const isDragging = ref(false)
const dropRect = ref<PixelRect>()
const isSlotUploading = ref(false)
const aspectRatio = computed(() => getAspectRatio(editor.canvas.ratioId))
const selectedLayer = computed(() =>
  editor.layers.find(
    (layer): layer is ImageLayer =>
      layer.id === editor.selectedLayerId && layer.type === 'image',
  ),
)
const selectedOverlayLayer = computed(() =>
  editor.layers.find(
    (layer): layer is TextLayer | ShapeLayer =>
      layer.id === editor.selectedLayerId &&
      (layer.type === 'text' || layer.type === 'shape'),
  ),
)
const selectedRect = computed(() => {
  if (!selectedLayer.value) return undefined
  return getLayerRect(selectedLayer.value)
})
const selectedOverlayRect = computed(() =>
  selectedOverlayLayer.value
    ? getOverlayLayerRect(selectedOverlayLayer.value)
    : undefined,
)
const hasSelectedLayer = computed(
  () => Boolean(selectedLayer.value) || Boolean(selectedOverlayLayer.value),
)
const selectionStyle = computed<CSSProperties>(() => {
  const rect = selectedRect.value ?? selectedOverlayRect.value
  if (!rect) return { display: 'none' }
  return {
    left: `${rect.x}px`,
    top: `${rect.y}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    borderRadius: selectedLayer.value
      ? `${editor.canvas.radius * getStyleScale()}px`
      : '8px',
    transform: selectedOverlayLayer.value
      ? `rotate(${selectedOverlayLayer.value.rotate}deg)`
      : undefined,
  }
})
const dropStyle = computed<CSSProperties>(() => {
  const rect = dropRect.value
  if (!rect) return { display: 'none' }
  return {
    left: `${rect.x}px`,
    top: `${rect.y}px`,
    width: `${rect.width}px`,
    height: `${rect.height}px`,
    borderRadius: `${editor.canvas.radius * getStyleScale()}px`,
  }
})

interface Point {
  x: number
  y: number
}

interface HitResult {
  layer: ImageLayer
  rect: PixelRect
  point: Point
}

interface OverlayHitResult {
  layer: TextLayer | ShapeLayer
  rect: PixelRect
  point: Point
}

interface DragState {
  pointerId: number
  layerId: string
  startPoint: Point
  startOffsetX: number
  startOffsetY: number
  rect: PixelRect
}

interface PinchState {
  layerId: string
  lastDistance: number
  rect: PixelRect
}

interface ReplaceState {
  pointerId: number
  sourceSlotId: string
  startPoint: Point
  moved: boolean
  targetSlotId: string | undefined
}

interface OverlayDragState {
  pointerId: number
  layerId: string
  startPoint: Point
  startX: number
  startY: number
}

type OverlayHandleState =
  | {
      type: 'resize'
      pointerId: number
      layerId: string
      center: Point
      lastDistance: number
    }
  | {
      type: 'rotate'
      pointerId: number
      layerId: string
      center: Point
      startAngle: number
      startRotate: number
    }

let resizeObserver: ResizeObserver | undefined
let rendering = false
let renderRequested = false
let dragState: DragState | undefined
let pinchState: PinchState | undefined
let replaceState: ReplaceState | undefined
let overlayDragState: OverlayDragState | undefined
let overlayHandleState: OverlayHandleState | undefined
let pendingSlotId: string | undefined
const pointers = new Map<number, Point>()

function getStyleScale(): number {
  return Math.min(displayWidth.value, displayHeight.value) / 600
}

function getLayerRect(layer: ImageLayer): PixelRect | undefined {
  const targetSlot = editor.selectedTemplate.slots.find(
    (item) => item.id === layer.slotId,
  )
  if (!targetSlot) return undefined

  return resolveSlotRect(
    targetSlot,
    displayWidth.value,
    displayHeight.value,
    editor.canvas.gap * getStyleScale(),
  )
}

function getOverlayLayerRect(layer: TextLayer | ShapeLayer): PixelRect {
  return {
    x: layer.x * displayWidth.value,
    y: layer.y * displayHeight.value,
    width: layer.width * displayWidth.value,
    height: layer.height * displayHeight.value,
  }
}

function toCanvasPoint(event: MouseEvent): Point | undefined {
  if (!canvas.value) return undefined
  const bounds = canvas.value.getBoundingClientRect()
  if (bounds.width <= 0 || bounds.height <= 0) return undefined

  return {
    x: ((event.clientX - bounds.left) / bounds.width) * displayWidth.value,
    y: ((event.clientY - bounds.top) / bounds.height) * displayHeight.value,
  }
}

function hitTestSlot(
  event: MouseEvent,
): { slotId: string; rect: PixelRect; point: Point } | undefined {
  const point = toCanvasPoint(event)
  if (!point) return undefined

  for (const targetSlot of editor.selectedTemplate.slots) {
    const rect = resolveSlotRect(
      targetSlot,
      displayWidth.value,
      displayHeight.value,
      editor.canvas.gap * getStyleScale(),
    )
    if (
      point.x >= rect.x &&
      point.x <= rect.x + rect.width &&
      point.y >= rect.y &&
      point.y <= rect.y + rect.height
    ) {
      return { slotId: targetSlot.id, rect, point }
    }
  }
  return undefined
}

function hitTest(event: MouseEvent): HitResult | undefined {
  const slotHit = hitTestSlot(event)
  if (!slotHit) return undefined
  const layer = editor.layers.find(
    (item): item is ImageLayer =>
      item.type === 'image' &&
      item.visible &&
      item.slotId === slotHit.slotId,
  )
  return layer ? { layer, rect: slotHit.rect, point: slotHit.point } : undefined
}

function hitTestOverlay(event: MouseEvent): OverlayHitResult | undefined {
  const point = toCanvasPoint(event)
  if (!point) return undefined

  const overlayLayers = editor.layers
    .filter(
      (layer): layer is TextLayer | ShapeLayer =>
        layer.visible && (layer.type === 'text' || layer.type === 'shape'),
    )
    .reverse()

  for (const layer of overlayLayers) {
    const rect = getOverlayLayerRect(layer)
    if (
      point.x >= rect.x &&
      point.x <= rect.x + rect.width &&
      point.y >= rect.y &&
      point.y <= rect.y + rect.height
    ) {
      return { layer, rect, point }
    }
  }
  return undefined
}

function applyTransform(
  layer: ImageLayer,
  rect: PixelRect,
  scale: number,
  offsetX: number,
  offsetY: number,
): void {
  const asset = editor.assets.find((item) => item.id === layer.assetId)
  if (!asset) return

  editor.updateImageTransform(
    layer.id,
    constrainImageTransform(asset.width, asset.height, rect, {
      scale,
      offsetX,
      offsetY,
    }),
  )
}

function zoomLayer(
  layer: ImageLayer,
  rect: PixelRect,
  nextScale: number,
  anchor?: Point,
): void {
  const asset = editor.assets.find((item) => item.id === layer.assetId)
  if (!asset) return

  const resolvedScale = Math.min(5, Math.max(1, nextScale))
  let offsetX = layer.offsetX
  let offsetY = layer.offsetY
  if (anchor) {
    const current = calculateCoverPlacement(
      asset.width,
      asset.height,
      rect,
      layer.scale,
      layer.offsetX,
      layer.offsetY,
    )
    const next = calculateCoverPlacement(
      asset.width,
      asset.height,
      rect,
      resolvedScale,
    )
    const imageX = (anchor.x - current.x) / current.width
    const imageY = (anchor.y - current.y) / current.height
    offsetX = (anchor.x - imageX * next.width - next.x) / rect.width
    offsetY = (anchor.y - imageY * next.height - next.y) / rect.height
  }

  applyTransform(layer, rect, resolvedScale, offsetX, offsetY)
}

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

function distanceBetween(first: Point, second: Point): number {
  return Math.hypot(second.x - first.x, second.y - first.y)
}

function midpoint(first: Point, second: Point): Point {
  return {
    x: (first.x + second.x) / 2,
    y: (first.y + second.y) / 2,
  }
}

function pointAngle(point: Point, center: Point): number {
  return Math.atan2(point.y - center.y, point.x - center.x)
}

function startOverlayHandle(event: PointerEvent, type: 'resize' | 'rotate'): void {
  if (!selectedOverlayLayer.value || !selectedOverlayRect.value) return
  const point = toCanvasPoint(event)
  if (!point) return

  event.preventDefault()
  event.stopPropagation()
  const rect = selectedOverlayRect.value
  const center = {
    x: rect.x + rect.width / 2,
    y: rect.y + rect.height / 2,
  }
  ;(event.currentTarget as HTMLElement).setPointerCapture(event.pointerId)

  overlayHandleState =
    type === 'resize'
      ? {
          type,
          pointerId: event.pointerId,
          layerId: selectedOverlayLayer.value.id,
          center,
          lastDistance: Math.max(1, distanceBetween(center, point)),
        }
      : {
          type,
          pointerId: event.pointerId,
          layerId: selectedOverlayLayer.value.id,
          center,
          startAngle: pointAngle(point, center),
          startRotate: selectedOverlayLayer.value.rotate,
        }
}

function moveOverlayHandle(event: PointerEvent): void {
  if (!overlayHandleState || overlayHandleState.pointerId !== event.pointerId) return
  const point = toCanvasPoint(event)
  if (!point) return
  event.preventDefault()
  event.stopPropagation()

  if (overlayHandleState.type === 'resize') {
    const distance = Math.max(1, distanceBetween(overlayHandleState.center, point))
    editor.scaleOverlayLayer(
      overlayHandleState.layerId,
      distance / overlayHandleState.lastDistance,
    )
    overlayHandleState.lastDistance = distance
    return
  }

  const delta =
    ((pointAngle(point, overlayHandleState.center) -
      overlayHandleState.startAngle) *
      180) /
    Math.PI
  const rotation =
    ((overlayHandleState.startRotate + delta + 180 + 360) % 360) - 180
  editor.updateLayerRotation(overlayHandleState.layerId, rotation)
}

function endOverlayHandle(event: PointerEvent): void {
  if (!overlayHandleState || overlayHandleState.pointerId !== event.pointerId) return
  event.preventDefault()
  event.stopPropagation()
  const target = event.currentTarget as HTMLElement
  if (target.hasPointerCapture(event.pointerId)) {
    target.releasePointerCapture(event.pointerId)
  }
  overlayHandleState = undefined
}

function beginDrag(pointerId: number, point: Point, layer: ImageLayer, rect: PixelRect): void {
  dragState = {
    pointerId,
    layerId: layer.id,
    startPoint: point,
    startOffsetX: layer.offsetX,
    startOffsetY: layer.offsetY,
    rect,
  }
  isDragging.value = true
}

function beginReplace(pointerId: number, point: Point, layer: ImageLayer): void {
  replaceState = {
    pointerId,
    sourceSlotId: layer.slotId,
    startPoint: point,
    moved: false,
    targetSlotId: undefined,
  }
}

function beginOverlayDrag(
  pointerId: number,
  point: Point,
  layer: TextLayer | ShapeLayer,
): void {
  overlayDragState = {
    pointerId,
    layerId: layer.id,
    startPoint: point,
    startX: layer.x,
    startY: layer.y,
  }
  isDragging.value = true
}

function beginPinch(layer: ImageLayer, rect: PixelRect): void {
  const activePointers = [...pointers.values()]
  const first = activePointers[0]
  const second = activePointers[1]
  if (!first || !second) return

  pinchState = {
    layerId: layer.id,
    lastDistance: distanceBetween(first, second),
    rect,
  }
  dragState = undefined
  replaceState = undefined
  dropRect.value = undefined
}

function openSlotUpload(slotId: string): void {
  if (isSlotUploading.value) return
  pendingSlotId = slotId
  slotFileInput.value?.click()
}

async function onSlotFileInput(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  const targetSlotId = pendingSlotId
  input.value = ''
  pendingSlotId = undefined
  if (!file || !targetSlotId) return

  isSlotUploading.value = true
  renderError.value = ''
  try {
    const [asset] = await processImageFiles([file])
    if (!asset) return
    editor.addAssetsToLibrary([asset])
    editor.assignAssetToSlot(asset.id, targetSlotId)
  } catch (error) {
    renderError.value = error instanceof Error ? error.message : '图片读取失败'
  } finally {
    isSlotUploading.value = false
  }
}

function onPointerDown(event: PointerEvent): void {
  const overlayHit = hitTestOverlay(event)
  if (overlayHit) {
    event.preventDefault()
    editor.selectLayer(overlayHit.layer.id)
    canvas.value?.setPointerCapture(event.pointerId)
    pointers.set(event.pointerId, overlayHit.point)
    beginOverlayDrag(event.pointerId, overlayHit.point, overlayHit.layer)
    return
  }

  const hit = hitTest(event)
  if (!hit) {
    const emptySlot = hitTestSlot(event)
    editor.selectLayer(null)
    if (emptySlot && event.button === 0) openSlotUpload(emptySlot.slotId)
    return
  }
  if (
    pointers.size > 0 &&
    selectedLayer.value &&
    hit.layer.id !== selectedLayer.value.id
  ) {
    return
  }

  event.preventDefault()
  editor.selectLayer(hit.layer.id)
  canvas.value?.setPointerCapture(event.pointerId)
  pointers.set(event.pointerId, hit.point)

  if (pointers.size === 1) {
    if (event.pointerType === 'touch' || event.altKey) {
      beginDrag(event.pointerId, hit.point, hit.layer, hit.rect)
    } else {
      beginReplace(event.pointerId, hit.point, hit.layer)
    }
  } else if (pointers.size === 2 && selectedLayer.value) {
    const rect = getLayerRect(selectedLayer.value)
    if (rect) beginPinch(selectedLayer.value, rect)
  }
}

function onPointerMove(event: PointerEvent): void {
  if (!pointers.has(event.pointerId)) return
  const point = toCanvasPoint(event)
  if (!point) return

  event.preventDefault()
  pointers.set(event.pointerId, point)

  if (overlayDragState?.pointerId === event.pointerId) {
    editor.moveOverlayLayer(
      overlayDragState.layerId,
      overlayDragState.startX +
        (point.x - overlayDragState.startPoint.x) / displayWidth.value,
      overlayDragState.startY +
        (point.y - overlayDragState.startPoint.y) / displayHeight.value,
    )
    return
  }

  if (pointers.size >= 2 && pinchState) {
    const activePointers = [...pointers.values()]
    const first = activePointers[0]
    const second = activePointers[1]
    const layer = editor.layers.find(
      (item): item is ImageLayer =>
        item.id === pinchState?.layerId && item.type === 'image',
    )
    if (!first || !second || !layer) return

    const distance = distanceBetween(first, second)
    if (pinchState.lastDistance > 0) {
      zoomLayer(
        layer,
        pinchState.rect,
        layer.scale * (distance / pinchState.lastDistance),
        midpoint(first, second),
      )
    }
    pinchState.lastDistance = distance
    return
  }

  if (replaceState?.pointerId === event.pointerId) {
    const movedDistance = distanceBetween(replaceState.startPoint, point)
    if (movedDistance >= 6) {
      replaceState.moved = true
      isDragging.value = true
      const target = hitTestSlot(event)
      replaceState.targetSlotId =
        target && target.slotId !== replaceState.sourceSlotId
          ? target.slotId
          : undefined
      dropRect.value =
        target && replaceState.targetSlotId
          ? target.rect
          : undefined
    }
    return
  }

  if (!dragState || dragState.pointerId !== event.pointerId) return
  const layer = editor.layers.find(
    (item): item is ImageLayer =>
      item.id === dragState?.layerId && item.type === 'image',
  )
  if (!layer) return

  applyTransform(
    layer,
    dragState.rect,
    layer.scale,
    dragState.startOffsetX +
      (point.x - dragState.startPoint.x) / dragState.rect.width,
    dragState.startOffsetY +
      (point.y - dragState.startPoint.y) / dragState.rect.height,
  )
}

function onPointerEnd(event: PointerEvent): void {
  if (
    event.type === 'pointerup' &&
    replaceState?.pointerId === event.pointerId &&
    replaceState.moved
  ) {
    const target = hitTestSlot(event)
    const targetSlotId = replaceState.targetSlotId ?? target?.slotId
    if (targetSlotId && targetSlotId !== replaceState.sourceSlotId) {
      editor.moveImageBetweenSlots(replaceState.sourceSlotId, targetSlotId)
    }
  }

  pointers.delete(event.pointerId)
  if (canvas.value?.hasPointerCapture(event.pointerId)) {
    canvas.value.releasePointerCapture(event.pointerId)
  }

  pinchState = undefined
  dragState = undefined
  replaceState = undefined
  overlayDragState = undefined
  dropRect.value = undefined
  if (pointers.size === 1 && selectedLayer.value) {
    const [remaining] = pointers.entries()
    const rect = getLayerRect(selectedLayer.value)
    if (remaining && rect) {
      beginDrag(remaining[0], remaining[1], selectedLayer.value, rect)
      return
    }
  }
  isDragging.value = false
}

function onWheel(event: WheelEvent): void {
  const overlayHit = hitTestOverlay(event)
  if (overlayHit) {
    editor.selectLayer(overlayHit.layer.id)
    editor.scaleOverlayLayer(
      overlayHit.layer.id,
      Math.exp(-event.deltaY * 0.001),
    )
    return
  }

  const hit = hitTest(event)
  if (!hit) return

  editor.selectLayer(hit.layer.id)
  const factor = Math.exp(-event.deltaY * 0.001)
  zoomLayer(hit.layer, hit.rect, hit.layer.scale * factor, hit.point)
}

function onAssetDragOver(event: DragEvent): void {
  if (!event.dataTransfer || !Array.from(event.dataTransfer.types).includes(ASSET_DRAG_TYPE)) {
    return
  }
  event.preventDefault()
  event.dataTransfer.dropEffect = 'copy'
  dropRect.value = hitTestSlot(event)?.rect
}

function onAssetDragLeave(): void {
  dropRect.value = undefined
}

function onAssetDrop(event: DragEvent): void {
  event.preventDefault()
  const assetId = event.dataTransfer?.getData(ASSET_DRAG_TYPE)
  const target = hitTestSlot(event)
  dropRect.value = undefined
  if (assetId && target) {
    editor.assignAssetToSlot(assetId, target.slotId)
  }
}

function onDoubleClick(event: MouseEvent): void {
  if (hitTestOverlay(event)) return
  const hit = hitTest(event)
  if (!hit) return
  editor.selectLayer(hit.layer.id)
  editor.resetImageTransform(hit.layer.id)
}

function onKeyDown(event: KeyboardEvent): void {
  const target = event.target as HTMLElement | null
  if (
    target?.isContentEditable ||
    target?.tagName === 'INPUT' ||
    target?.tagName === 'TEXTAREA'
  ) {
    return
  }

  if (event.key === 'Escape') {
    editor.selectLayer(null)
  } else if (
    (event.key === 'Delete' || event.key === 'Backspace') &&
    editor.selectedLayerId
  ) {
    event.preventDefault()
    editor.removeLayer(editor.selectedLayerId)
  }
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

watch(() => editor.canvas.ratioId, resizeCanvas)
watch(() => editor.scene, requestRender, { deep: true })

onMounted(() => {
  resizeObserver = new ResizeObserver(resizeCanvas)
  if (stage.value) resizeObserver.observe(stage.value)
  window.addEventListener('keydown', onKeyDown)
  resizeCanvas()
})

onBeforeUnmount(() => {
  resizeObserver?.disconnect()
  window.removeEventListener('keydown', onKeyDown)
  pointers.clear()
})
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
        class="block h-full w-full touch-none select-none"
        :class="isDragging ? 'cursor-grabbing' : 'cursor-grab'"
        role="img"
        aria-label="当前拼图画布，拖动图片可互换，按住 Alt 拖动可调整位置"
        @pointerdown="onPointerDown"
        @pointermove="onPointerMove"
        @pointerup="onPointerEnd"
        @pointercancel="onPointerEnd"
        @wheel.prevent="onWheel"
        @dblclick="onDoubleClick"
        @dragover="onAssetDragOver"
        @dragleave="onAssetDragLeave"
        @drop="onAssetDrop"
      ></canvas>

      <div
        v-if="hasSelectedLayer"
        class="pointer-events-none absolute border-2 border-brand-500 shadow-[0_0_0_1px_rgba(255,255,255,0.8)]"
        :style="selectionStyle"
      >
        <template v-if="selectedOverlayLayer">
          <span
            class="absolute left-1/2 top-[-28px] h-7 -translate-x-1/2 border-l border-dashed border-brand-500"
          ></span>
          <button
            type="button"
            class="pointer-events-auto absolute left-1/2 top-[-42px] grid h-6 w-6 -translate-x-1/2 touch-none place-items-center rounded-full border-2 border-brand-500 bg-white text-brand-600 shadow-md cursor-grab active:cursor-grabbing"
            aria-label="拖动旋转图层"
            @pointerdown="startOverlayHandle($event, 'rotate')"
            @pointermove="moveOverlayHandle"
            @pointerup="endOverlayHandle"
            @pointercancel="endOverlayHandle"
          >
            <RotateCw :size="12" :stroke-width="2.5" />
          </button>

          <button
            v-for="handle in [
              '-left-1.5 -top-1.5 cursor-nwse-resize',
              '-right-1.5 -top-1.5 cursor-nesw-resize',
              '-bottom-1.5 -left-1.5 cursor-nesw-resize',
              '-bottom-1.5 -right-1.5 cursor-nwse-resize',
            ]"
            :key="handle"
            type="button"
            class="pointer-events-auto absolute h-3.5 w-3.5 touch-none rounded-sm border-2 border-brand-500 bg-white shadow-sm"
            :class="handle"
            aria-label="拖动缩放图层"
            @pointerdown="startOverlayHandle($event, 'resize')"
            @pointermove="moveOverlayHandle"
            @pointerup="endOverlayHandle"
            @pointercancel="endOverlayHandle"
          ></button>
        </template>
      </div>

      <div
        v-if="dropRect"
        class="pointer-events-none absolute border-3 border-emerald-500 bg-emerald-400/20 shadow-[inset_0_0_0_2px_rgba(255,255,255,0.8)]"
        :style="dropStyle"
      ></div>
    </div>

    <p
      v-if="editor.assets.length === 0"
      class="pointer-events-none absolute bottom-4 left-1/2 m-0 -translate-x-1/2 rounded-full bg-white/90 px-3 py-1.5 text-center text-xs text-slate-500 shadow-sm"
    >
      从左侧上传图片开始创作
    </p>
    <p
      v-else-if="!hasSelectedLayer"
      class="pointer-events-none absolute bottom-4 left-1/2 m-0 -translate-x-1/2 rounded-full bg-white/90 px-3 py-1.5 text-center text-xs text-slate-500 shadow-sm"
    >
      点击图层后可拖动，滚轮缩放，Delete 删除
    </p>
    <p
      v-if="renderError"
      class="absolute left-1/2 top-4 m-0 -translate-x-1/2 rounded-lg bg-red-50 px-3 py-2 text-xs text-red-600"
    >
      {{ renderError }}
    </p>

    <input
      ref="slotFileInput"
      class="hidden"
      type="file"
      accept="image/*"
      :disabled="isSlotUploading"
      @change="onSlotFileInput"
    />
  </main>
</template>
