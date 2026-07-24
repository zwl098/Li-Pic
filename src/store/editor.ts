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
    assets.value.push(...nextAssets.filter((asset) => !knownIds.has(asset.id)))
    reflowImages()
  }

  function updateCanvas(patch: Partial<CanvasSettings>): void {
    canvas.value = { ...canvas.value, ...patch }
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
    updateCanvas,
    clearProject,
    snapshot,
  }
})
