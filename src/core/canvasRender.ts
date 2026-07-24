import {
  calculateCoverPlacement,
  constrainImageTransform,
  ImageResourceCache,
} from '@/core/imageProcessor'
import { resolveSlotRect } from '@/core/layout'
import type {
  ImageLayer,
  PixelRect,
  RenderScene,
  ShapeLayer,
  TextLayer,
} from '@/types/editor'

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
  context.lineCap = 'round'
  const centerX = rect.x + rect.width / 2
  const centerY = rect.y + rect.height / 2
  context.beginPath()
  context.moveTo(centerX - iconSize / 2, centerY)
  context.lineTo(centerX + iconSize / 2, centerY)
  context.moveTo(centerX, centerY - iconSize / 2)
  context.lineTo(centerX, centerY + iconSize / 2)
  context.stroke()
}

function applyLayerTransform(
  context: CanvasRenderingContext2D,
  layer: TextLayer | ShapeLayer,
  width: number,
  height: number,
): { width: number; height: number } {
  const layerWidth = layer.width * width
  const layerHeight = layer.height * height
  context.translate(
    layer.x * width + layerWidth / 2,
    layer.y * height + layerHeight / 2,
  )
  context.rotate((layer.rotate * Math.PI) / 180)
  return { width: layerWidth, height: layerHeight }
}

function drawTextLayer(
  context: CanvasRenderingContext2D,
  layer: TextLayer,
  width: number,
  height: number,
  styleScale: number,
): void {
  context.save()
  const bounds = applyLayerTransform(context, layer, width, height)
  context.fillStyle = layer.color
  context.font = `${layer.fontWeight} ${layer.fontSize * styleScale}px ${layer.fontFamily}`
  context.textAlign = layer.textAlign
  context.textBaseline = 'middle'
  context.shadowColor = 'rgba(15, 23, 42, 0.45)'
  context.shadowBlur = 4 * styleScale
  const textX =
    layer.textAlign === 'left'
      ? -bounds.width / 2
      : layer.textAlign === 'right'
        ? bounds.width / 2
        : 0
  context.fillText(layer.text, textX, 0, bounds.width)
  context.restore()
}

function drawShapeLayer(
  context: CanvasRenderingContext2D,
  layer: ShapeLayer,
  width: number,
  height: number,
  styleScale: number,
): void {
  context.save()
  const bounds = applyLayerTransform(context, layer, width, height)
  const left = -bounds.width / 2
  const top = -bounds.height / 2
  const right = bounds.width / 2
  context.fillStyle = layer.fill
  context.strokeStyle = layer.stroke
  context.lineWidth = Math.max(0.75, layer.strokeWidth * styleScale)
  context.lineCap = 'round'
  context.lineJoin = 'round'
  context.setLineDash(
    layer.strokeStyle === 'dashed'
      ? [8 * styleScale, 6 * styleScale]
      : [],
  )
  context.globalAlpha = layer.opacity

  context.beginPath()
  if (layer.shape === 'circle') {
    context.ellipse(0, 0, bounds.width / 2, bounds.height / 2, 0, 0, Math.PI * 2)
  } else if (layer.shape === 'arrow') {
    const headSize = Math.min(bounds.height * 0.32, bounds.width * 0.18)
    context.moveTo(left, 0)
    context.lineTo(right, 0)
    context.moveTo(right - headSize, -headSize)
    context.lineTo(right, 0)
    context.lineTo(right - headSize, headSize)
  } else {
    context.rect(left, top, bounds.width, bounds.height)
  }
  if (layer.shape !== 'arrow' && layer.fillEnabled) context.fill()
  if (layer.strokeWidth > 0) context.stroke()
  context.restore()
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
      const transform = constrainImageTransform(asset.width, asset.height, rect, {
        scale: imageLayer.scale,
        offsetX: imageLayer.offsetX,
        offsetY: imageLayer.offsetY,
      })
      const placement = calculateCoverPlacement(
        asset.width,
        asset.height,
        rect,
        transform.scale,
        transform.offsetX,
        transform.offsetY,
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

  for (const layer of scene.layers) {
    if (!layer.visible) continue
    if (layer.type === 'text') {
      drawTextLayer(context, layer, width, height, styleScale)
    } else if (layer.type === 'shape') {
      drawShapeLayer(context, layer, width, height, styleScale)
    }
  }
}
