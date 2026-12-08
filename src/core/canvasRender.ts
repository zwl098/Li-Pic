import {
  calculateCoverPlacement,
  constrainImageTransform,
  ImageResourceCache,
} from '@/core/imageProcessor'
import { resolveCanvasSlotRect } from '@/core/layout'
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
  showPlaceholders?: boolean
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

function drawEmptySlot(context: CanvasRenderingContext2D, rect: PixelRect, showBackground: boolean): void {
  context.fillStyle = showBackground ? 'rgb(241 242 244 / 30%)' : '#f1f2f4'
  context.fillRect(rect.x, rect.y, rect.width, rect.height)

  const iconSize = Math.min(20, Math.min(rect.width, rect.height) * 0.25)
  context.strokeStyle = '#344357'
  context.lineWidth = 1.5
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

function drawWatermark(
  context: CanvasRenderingContext2D,
  { watermark }: RenderScene['canvas'],
  width: number,
  height: number,
  scale: number,
): void {
  const text = watermark.text.trim()
  if (!watermark.enabled || !text) return

  context.save()
  const size = Math.max(1, watermark.fontSize * scale)
  const spacing = { sparse: 1.5, medium: 1, dense: 0.7 }[watermark.density]
  context.globalAlpha = watermark.opacity
  context.font = `600 ${size}px sans-serif`
  context.fillStyle = '#172333'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.translate(width / 2, height / 2)
  const angle = watermark.angle * Math.PI / 180
  context.rotate(angle)

  const textWidth = context.measureText(text).width
  const stepX = Math.max(24, textWidth + size * 4 * spacing)
  const stepY = Math.max(16, size * 5 * spacing)
  const boundX = (Math.abs(Math.cos(angle)) * width + Math.abs(Math.sin(angle)) * height + textWidth) / 2
  const boundY = (Math.abs(Math.sin(angle)) * width + Math.abs(Math.cos(angle)) * height + size) / 2
  for (let row = -Math.ceil(boundY / stepY); row <= boundY / stepY; row++) {
    const offset = row % 2 === 0 ? 0 : stepX / 2
    for (let x = -Math.ceil((boundX + offset) / stepX) * stepX + offset; x <= boundX; x += stepX) {
      context.fillText(text, x, row * stepY)
    }
  }
  context.restore()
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
  const assetById = new Map(scene.assets.map((asset) => [asset.id, asset]))
  const imageLayers = scene.layers.filter(
    (layer): layer is ImageLayer => layer.type === 'image' && layer.visible,
  )
  const imageSources = new Set(
    imageLayers.flatMap((layer) => assetById.get(layer.assetId)?.url ?? []),
  )
  const background = scene.canvas.backgroundImage
  if (background) imageSources.add(background.url)

  const decodedImages = new Map(await Promise.all(
    [...imageSources].map(async (url) => [url, await imageCache.get(url).catch(() => undefined)] as const),
  ))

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
  const backgroundImage = background && decodedImages.get(background.url)
  if (background && backgroundImage) {
    const placement = calculateCoverPlacement(background.width, background.height, { x: 0, y: 0, width, height })
    context.drawImage(backgroundImage, placement.x, placement.y, placement.width, placement.height)
  }

  const styleScale = Math.min(width, height) / 600
  const imagesBySlot = new Map(imageLayers.map((layer) => [layer.slotId, layer]))

  for (const targetSlot of scene.template.slots) {
    const rect = resolveCanvasSlotRect(targetSlot, width, height, scene.canvas, scene.template.grid)
    if (rect.width <= 0 || rect.height <= 0) continue
    const imageLayer = imagesBySlot.get(targetSlot.id)
    const asset = imageLayer ? assetById.get(imageLayer.assetId) : undefined
    const image = asset && decodedImages.get(asset.url)

    context.save()
    roundedRectPath(context, rect, scene.canvas.radius * styleScale)
    context.clip()

    if (asset && imageLayer && image) {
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
    } else if (dimensions.showPlaceholders) {
      drawEmptySlot(context, rect, Boolean(backgroundImage) || scene.canvas.backgroundColor !== '#ffffff')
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
  drawWatermark(context, scene.canvas, width, height, styleScale)
}
