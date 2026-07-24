import type { ImageAsset, PixelRect } from '@/types/editor'

export const ASSET_DRAG_TYPE = 'application/x-li-pic-asset-id'

export interface ImagePlacement extends PixelRect {
  scale: number
}

export interface ImageTransform {
  scale: number
  offsetX: number
  offsetY: number
}

function createId(): string {
  return typeof crypto !== 'undefined' && 'randomUUID' in crypto
    ? `asset-${crypto.randomUUID()}`
    : `asset-${Date.now()}-${Math.random().toString(16).slice(2)}`
}

export function calculateCoverPlacement(
  imageWidth: number,
  imageHeight: number,
  target: PixelRect,
  zoom = 1,
  offsetX = 0,
  offsetY = 0,
): ImagePlacement {
  if (imageWidth <= 0 || imageHeight <= 0 || target.width <= 0 || target.height <= 0) {
    throw new Error('图片和目标区域尺寸必须大于 0')
  }

  const scale = Math.max(target.width / imageWidth, target.height / imageHeight) *
    Math.max(1, zoom)
  const width = imageWidth * scale
  const height = imageHeight * scale

  return {
    x: target.x + (target.width - width) / 2 + offsetX * target.width,
    y: target.y + (target.height - height) / 2 + offsetY * target.height,
    width,
    height,
    scale,
  }
}

export function constrainImageTransform(
  imageWidth: number,
  imageHeight: number,
  target: PixelRect,
  transform: ImageTransform,
): ImageTransform {
  const scale = Math.min(5, Math.max(1, transform.scale))
  const centered = calculateCoverPlacement(
    imageWidth,
    imageHeight,
    target,
    scale,
  )
  const maxOffsetX = Math.max(
    0,
    (centered.width - target.width) / (2 * target.width),
  )
  const maxOffsetY = Math.max(
    0,
    (centered.height - target.height) / (2 * target.height),
  )
  const clampOffset = (value: number, maximum: number): number =>
    maximum === 0 ? 0 : Math.min(maximum, Math.max(-maximum, value))

  return {
    scale,
    offsetX: clampOffset(transform.offsetX, maxOffsetX),
    offsetY: clampOffset(transform.offsetY, maxOffsetY),
  }
}

export function loadImage(url: string): Promise<HTMLImageElement> {
  return new Promise((resolve, reject) => {
    const image = new Image()
    image.decoding = 'async'
    image.onload = () => resolve(image)
    image.onerror = () => reject(new Error('图片解码失败'))
    image.src = url
  })
}

export class ImageResourceCache {
  private readonly resources = new Map<string, Promise<HTMLImageElement>>()

  get(url: string): Promise<HTMLImageElement> {
    const existing = this.resources.get(url)
    if (existing) return existing

    const resource = loadImage(url).catch((error: unknown) => {
      this.resources.delete(url)
      throw error
    })
    this.resources.set(url, resource)
    return resource
  }

  delete(url: string): void {
    this.resources.delete(url)
  }

  clear(): void {
    this.resources.clear()
  }
}

export const imageResourceCache = new ImageResourceCache()

async function createAsset(file: File): Promise<ImageAsset> {
  if (!file.type.startsWith('image/')) {
    throw new Error(`${file.name} 不是有效的图片文件`)
  }

  const url = URL.createObjectURL(file)
  try {
    const image = await loadImage(url)
    return {
      id: createId(),
      name: file.name,
      url,
      width: image.naturalWidth,
      height: image.naturalHeight,
      mimeType: file.type || 'image/*',
    }
  } catch (error) {
    URL.revokeObjectURL(url)
    throw error
  }
}

export async function processImageFiles(files: Iterable<File>): Promise<ImageAsset[]> {
  const assets: ImageAsset[] = []
  try {
    for (const file of files) {
      assets.push(await createAsset(file))
    }
    return assets
  } catch (error) {
    releaseImageAssets(assets)
    throw error
  }
}

export function releaseImageAssets(assets: readonly ImageAsset[]): void {
  assets.forEach((asset) => URL.revokeObjectURL(asset.url))
}
