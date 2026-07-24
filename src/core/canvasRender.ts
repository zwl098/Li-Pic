import { calculateCoverPlacement, ImageResourceCache } from '@/core/imageProcessor'
import { resolveSlotRect } from '@/core/layout'
import type { ImageLayer, PixelRect, RenderScene } from '@/types/editor'

export interface RenderDimensions {
  width: number
  height: number
  pixelRatio?: number
}

function roundedRectPath(
  context: CanvasRenderingContext2D,
  rect: PixelRect,
  radius: number,
): void {
  const resolvedRadius = Math.min(
    Math.max(0, radius),
    rect.width / 2,
    rect.height / 2,
  )

  context.beginPath()
  context.roundRect(rect.x, rect.y, rect.width, rect.height, resolvedRadius)
}

function drawEmptySlot(context: CanvasRenderingContext2D, rect: PixelRect): void {
  context.fillStyle = '#e2e8f0'
  context.fillRect(rect.x, rect.y, rect.width, rect.height)

  const iconSize = Math.min(rect.width, rect.height) * 0.16
  context.strokeStyle = '#94a3b8'
  context.lineWidth = Math.max(1.5, iconSize * 0.08)
  context.strokeRect(
    rect.x + (rect.width - iconSize) / 2,
    rect.y + (rect.height - iconSize) / 2,
    iconSize,
    iconSize * 0.76,
  )
}

export async function renderScene(
  canvas: HTMLCanvasElement,
  scene: RenderScene,
  dimensions: RenderDimensions,
  imageCache: ImageResourceCache,
): Promise<void> {
  const pixelRatio = Math.max(1, dimensions.pixelRatio ?? 1)
  const width = Math.max(1, dimensions.width)
  const height = Math.max(1, dimensions.height)
  const targetWidth = Math.round(width * pixelRatio)
  const targetHeight = Math.round(height * pixelRatio)

  if (canvas.width !== targetWidth || canvas.height !== targetHeight) {
    canvas.width = targetWidth
    canvas.height = targetHeight
  }

  const context = canvas.getContext('2d')
  if (!context) throw new Error('当前浏览器不支持 Canvas 2D')

  context.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0)
  context.clearRect(0, 0, width, height)
  context.fillStyle = scene.canvas.backgroundColor
  context.fillRect(0, 0, width, height)
  context.imageSmoothingEnabled = true
  context.imageSmoothingQuality = 'high'

  const styleScale = Math.min(width, height) / 600
  const imageLayers = scene.layers.filter(
    (layer): layer is ImageLayer => layer.type === 'image' && layer.visible,
  )

  for (const targetSlot of scene.template.slots) {
    const rect = resolveSlotRect(
      targetSlot,
      width,
      height,
      scene.canvas.gap * styleScale,
    )
    const imageLayer = imageLayers.find((layer) => layer.slotId === targetSlot.id)
    const asset = imageLayer
      ? scene.assets.find((item) => item.id === imageLayer.assetId)
      : undefined

    context.save()
    roundedRectPath(context, rect, scene.canvas.radius * styleScale)
    context.clip()

    if (!asset || !imageLayer) {
      drawEmptySlot(context, rect)
      context.restore()
      continue
    }

    try {
      const image = await imageCache.get(asset.url)
      const placement = calculateCoverPlacement(
        asset.width,
        asset.height,
        rect,
        imageLayer.scale,
        imageLayer.offsetX,
        imageLayer.offsetY,
      )
      context.drawImage(
        image,
        placement.x,
        placement.y,
        placement.width,
        placement.height,
      )
    } catch {
      drawEmptySlot(context, rect)
    }

    context.restore()
  }
}
