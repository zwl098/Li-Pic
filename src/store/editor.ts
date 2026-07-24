import { computed, ref } from 'vue'
import { defineStore } from 'pinia'

import { getTemplate } from '@/core/layout'
import type {
  CanvasSettings,
  EditorSnapshot,
  ImageAsset,
  ImageLayer,
  Layer,
  RenderScene,
  ShapeLayer,
  TextLayer,
} from '@/types/editor'

const DEFAULT_CANVAS: CanvasSettings = {
  ratioId: '1:1',
  gap: 10,
  radius: 8,
  backgroundColor: '#ffffff',
  shadow: false,
}

function createId(prefix: string): string {
  const suffix =
    typeof crypto !== 'undefined' && 'randomUUID' in crypto
      ? crypto.randomUUID()
      : `${Date.now()}-${Math.random().toString(16).slice(2)}`
  return `${prefix}-${suffix}`
}

export const useEditorStore = defineStore('editor', () => {
  const templateId = ref('four-grid')
  const assets = ref<ImageAsset[]>([])
  const layers = ref<Layer[]>([])
  const canvas = ref<CanvasSettings>({ ...DEFAULT_CANVAS })
  const selectedLayerId = ref<string | null>(null)

  const selectedTemplate = computed(() => getTemplate(templateId.value))
  const scene = computed<RenderScene>(() => ({
    template: selectedTemplate.value,
    assets: assets.value,
    layers: layers.value,
    canvas: canvas.value,
  }))

  function createImageLayer(asset: ImageAsset, slotId: string): ImageLayer {
    const targetSlot = selectedTemplate.value.slots.find((item) => item.id === slotId)

    return {
      id: createId('layer'),
      type: 'image',
      assetId: asset.id,
      slotId,
      x: targetSlot?.x ?? 0,
      y: targetSlot?.y ?? 0,
      width: targetSlot?.width ?? 1,
      height: targetSlot?.height ?? 1,
      rotate: 0,
      visible: true,
      scale: 1,
      offsetX: 0,
      offsetY: 0,
    }
  }

  function reflowImages(): void {
    const nonImageLayers = layers.value.filter((layer) => layer.type !== 'image')
    const previousImages = new Map(
      layers.value
        .filter((layer): layer is ImageLayer => layer.type === 'image')
        .map((layer) => [layer.assetId, layer]),
    )

    const imageLayers = selectedTemplate.value.slots.flatMap((targetSlot, index) => {
      const asset = assets.value[index]
      if (!asset) return []

      const previous = previousImages.get(asset.id)
      const next = createImageLayer(asset, targetSlot.id)
      if (previous) {
        next.id = previous.id
        next.scale = previous.scale
        next.offsetX = previous.offsetX
        next.offsetY = previous.offsetY
      }
      return [next]
    })

    layers.value = [...imageLayers, ...nonImageLayers]
  }

  function setTemplate(nextTemplateId: string): void {
    templateId.value = getTemplate(nextTemplateId).id
    reflowImages()
  }

  function addAssets(nextAssets: ImageAsset[]): void {
    const knownIds = new Set(assets.value.map((asset) => asset.id))
    const uniqueAssets = nextAssets.filter((asset) => !knownIds.has(asset.id))
    assets.value.push(...uniqueAssets)

    const occupiedSlots = new Set(
      layers.value
        .filter((layer): layer is ImageLayer => layer.type === 'image')
        .map((layer) => layer.slotId),
    )
    const emptySlots = selectedTemplate.value.slots.filter(
      (targetSlot) => !occupiedSlots.has(targetSlot.id),
    )
    const nextLayers = uniqueAssets.flatMap((asset, index) => {
      const targetSlot = emptySlots[index]
      return targetSlot ? [createImageLayer(asset, targetSlot.id)] : []
    })
    layers.value = [...layers.value, ...nextLayers]
  }

  function addAssetsToLibrary(nextAssets: ImageAsset[]): void {
    const knownIds = new Set(assets.value.map((asset) => asset.id))
    assets.value.push(...nextAssets.filter((asset) => !knownIds.has(asset.id)))
  }

  function assignAssetToSlot(assetId: string, slotId: string): void {
    const asset = assets.value.find((item) => item.id === assetId)
    const targetSlot = selectedTemplate.value.slots.find((item) => item.id === slotId)
    if (!asset || !targetSlot) return

    const existingLayer = layers.value.find(
      (layer): layer is ImageLayer =>
        layer.type === 'image' && layer.slotId === slotId,
    )
    if (existingLayer) {
      existingLayer.assetId = assetId
      existingLayer.scale = 1
      existingLayer.offsetX = 0
      existingLayer.offsetY = 0
      selectedLayerId.value = existingLayer.id
      return
    }

    const nextLayer = createImageLayer(asset, slotId)
    layers.value = [nextLayer, ...layers.value]
    selectedLayerId.value = nextLayer.id
  }

  function moveImageBetweenSlots(sourceSlotId: string, targetSlotId: string): void {
    if (sourceSlotId === targetSlotId) return

    const sourceLayer = layers.value.find(
      (layer): layer is ImageLayer =>
        layer.type === 'image' && layer.slotId === sourceSlotId,
    )
    const targetLayer = layers.value.find(
      (layer): layer is ImageLayer =>
        layer.type === 'image' && layer.slotId === targetSlotId,
    )
    const sourceSlot = selectedTemplate.value.slots.find(
      (item) => item.id === sourceSlotId,
    )
    const targetSlot = selectedTemplate.value.slots.find(
      (item) => item.id === targetSlotId,
    )
    if (!sourceLayer || !sourceSlot || !targetSlot) return

    if (targetLayer) {
      const sourceTransform = {
        assetId: sourceLayer.assetId,
        scale: sourceLayer.scale,
        offsetX: sourceLayer.offsetX,
        offsetY: sourceLayer.offsetY,
      }
      sourceLayer.assetId = targetLayer.assetId
      sourceLayer.scale = targetLayer.scale
      sourceLayer.offsetX = targetLayer.offsetX
      sourceLayer.offsetY = targetLayer.offsetY
      targetLayer.assetId = sourceTransform.assetId
      targetLayer.scale = sourceTransform.scale
      targetLayer.offsetX = sourceTransform.offsetX
      targetLayer.offsetY = sourceTransform.offsetY
      selectedLayerId.value = targetLayer.id
      return
    }

    sourceLayer.slotId = targetSlot.id
    sourceLayer.x = targetSlot.x
    sourceLayer.y = targetSlot.y
    sourceLayer.width = targetSlot.width
    sourceLayer.height = targetSlot.height
    selectedLayerId.value = sourceLayer.id
  }

  function updateCanvas(patch: Partial<CanvasSettings>): void {
    canvas.value = { ...canvas.value, ...patch }
  }

  function selectLayer(layerId: string | null): void {
    selectedLayerId.value = layerId
  }

  function updateImageTransform(
    layerId: string,
    patch: Partial<Pick<ImageLayer, 'scale' | 'offsetX' | 'offsetY'>>,
  ): void {
    const layer = layers.value.find(
      (item): item is ImageLayer => item.id === layerId && item.type === 'image',
    )
    if (!layer) return

    if (patch.scale !== undefined) layer.scale = patch.scale
    if (patch.offsetX !== undefined) layer.offsetX = patch.offsetX
    if (patch.offsetY !== undefined) layer.offsetY = patch.offsetY
  }

  function resetImageTransform(layerId: string): void {
    updateImageTransform(layerId, { scale: 1, offsetX: 0, offsetY: 0 })
  }

  function addText(text: string): void {
    const layer: TextLayer = {
      id: createId('text'),
      type: 'text',
      text,
      x: 0.2,
      y: 0.42,
      width: 0.6,
      height: 0.16,
      rotate: 0,
      visible: true,
      fontSize: 42,
      color: '#ffffff',
      fontFamily: 'sans-serif',
      fontWeight: 600,
      textAlign: 'center',
    }
    layers.value.push(layer)
    selectedLayerId.value = layer.id
  }

  function addShape(shape: ShapeLayer['shape']): void {
    const geometry =
      shape === 'arrow'
        ? { x: 0.25, y: 0.42, width: 0.5, height: 0.16 }
        : shape === 'circle'
          ? { x: 0.32, y: 0.32, width: 0.36, height: 0.36 }
          : { x: 0.25, y: 0.34, width: 0.5, height: 0.32 }
    const layer: ShapeLayer = {
      id: createId('shape'),
      type: 'shape',
      shape,
      ...geometry,
      rotate: 0,
      visible: true,
      fill: '#ef4444',
      fillEnabled: false,
      stroke: '#ef4444',
      strokeWidth: 2,
      strokeStyle: 'solid',
      opacity: 1,
    }
    layers.value.push(layer)
    selectedLayerId.value = layer.id
  }

  function moveOverlayLayer(layerId: string, x: number, y: number): void {
    const layer = layers.value.find(
      (item): item is TextLayer | ShapeLayer =>
        item.id === layerId && (item.type === 'text' || item.type === 'shape'),
    )
    if (!layer) return
    layer.x = Math.min(1 - layer.width, Math.max(0, x))
    layer.y = Math.min(1 - layer.height, Math.max(0, y))
  }

  function scaleOverlayLayer(layerId: string, factor: number): void {
    const layer = layers.value.find(
      (item): item is TextLayer | ShapeLayer =>
        item.id === layerId && (item.type === 'text' || item.type === 'shape'),
    )
    if (!layer) return

    const centerX = layer.x + layer.width / 2
    const centerY = layer.y + layer.height / 2
    const width = Math.min(0.95, Math.max(0.08, layer.width * factor))
    const height = Math.min(0.95, Math.max(0.06, layer.height * factor))
    layer.width = width
    layer.height = height
    layer.x = Math.min(1 - width, Math.max(0, centerX - width / 2))
    layer.y = Math.min(1 - height, Math.max(0, centerY - height / 2))
    if (layer.type === 'text') {
      layer.fontSize = Math.min(180, Math.max(12, layer.fontSize * factor))
    }
  }

  function removeLayer(layerId: string): void {
    layers.value = layers.value.filter((layer) => layer.id !== layerId)
    if (selectedLayerId.value === layerId) selectedLayerId.value = null
  }

  function updateTextLayer(
    layerId: string,
    patch: Partial<
      Pick<
        TextLayer,
        'text' | 'fontSize' | 'color' | 'fontFamily' | 'fontWeight' | 'textAlign'
      >
    >,
  ): void {
    const layer = layers.value.find(
      (item): item is TextLayer => item.id === layerId && item.type === 'text',
    )
    if (!layer) return
    Object.assign(layer, patch)
  }

  function updateShapeLayer(
    layerId: string,
    patch: Partial<
      Pick<
        ShapeLayer,
        | 'shape'
        | 'fill'
        | 'fillEnabled'
        | 'stroke'
        | 'strokeWidth'
        | 'strokeStyle'
        | 'opacity'
      >
    >,
  ): void {
    const layer = layers.value.find(
      (item): item is ShapeLayer => item.id === layerId && item.type === 'shape',
    )
    if (!layer) return
    Object.assign(layer, patch)
  }

  function updateLayerRotation(layerId: string, rotate: number): void {
    const layer = layers.value.find((item) => item.id === layerId)
    if (layer) layer.rotate = Math.min(180, Math.max(-180, rotate))
  }

  function moveLayerOrder(layerId: string, direction: 'forward' | 'backward'): void {
    const overlayIndices = layers.value.flatMap((layer, index) =>
      layer.type === 'text' || layer.type === 'shape' ? [index] : [],
    )
    const position = overlayIndices.findIndex(
      (index) => layers.value[index]?.id === layerId,
    )
    if (position < 0) return
    const targetPosition =
      direction === 'forward'
        ? Math.min(overlayIndices.length - 1, position + 1)
        : Math.max(0, position - 1)
    if (targetPosition === position) return
    const index = overlayIndices[position]
    const targetIndex = overlayIndices[targetPosition]
    if (index === undefined || targetIndex === undefined) return
    const layer = layers.value[index]
    const targetLayer = layers.value[targetIndex]
    if (!layer || !targetLayer) return
    layers.value[index] = targetLayer
    layers.value[targetIndex] = layer
  }

  function clearProject(): ImageAsset[] {
    const removedAssets = [...assets.value]
    assets.value = []
    layers.value = []
    selectedLayerId.value = null
    return removedAssets
  }

  function snapshot(): EditorSnapshot {
    return structuredClone({
      templateId: templateId.value,
      assets: assets.value,
      layers: layers.value,
      canvas: canvas.value,
      selectedLayerId: selectedLayerId.value,
    })
  }

  return {
    templateId,
    assets,
    layers,
    canvas,
    selectedLayerId,
    selectedTemplate,
    scene,
    setTemplate,
    addAssets,
    addAssetsToLibrary,
    assignAssetToSlot,
    moveImageBetweenSlots,
    updateCanvas,
    selectLayer,
    updateImageTransform,
    resetImageTransform,
    addText,
    addShape,
    moveOverlayLayer,
    scaleOverlayLayer,
    removeLayer,
    updateTextLayer,
    updateShapeLayer,
    updateLayerRotation,
    moveLayerOrder,
    clearProject,
    snapshot,
  }
})
