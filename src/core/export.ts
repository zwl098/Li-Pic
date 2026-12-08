import { renderScene } from '@/core/canvasRender'
import { ImageResourceCache } from '@/core/imageProcessor'
import { getAspectRatio } from '@/core/layout'
import type { ExportFormat, RenderScene } from '@/types/editor'

export interface ExportOptions {
  format: ExportFormat
  quality?: number
  maxEdge?: number
  filename?: string
}

function resolveExportSize(ratio: number, maxEdge: number): {
  width: number
  height: number
} {
  return ratio >= 1
    ? { width: maxEdge, height: Math.round(maxEdge / ratio) }
    : { width: Math.round(maxEdge * ratio), height: maxEdge }
}

function canvasToBlob(
  canvas: HTMLCanvasElement,
  format: ExportFormat,
  quality: number,
): Promise<Blob> {
  return new Promise((resolve, reject) => {
    canvas.toBlob(
      (blob) => {
        if (blob) resolve(blob)
        else reject(new Error('图片导出失败'))
      },
      format,
      quality,
    )
  })
}

export async function createExportBlob(
  scene: RenderScene,
  imageCache: ImageResourceCache,
  options: ExportOptions,
): Promise<Blob> {
  const maxEdge = Math.max(512, options.maxEdge ?? 3000)
  const size = resolveExportSize(getAspectRatio(scene.canvas.ratioId), maxEdge)
  const canvas = document.createElement('canvas')

  await renderScene(canvas, scene, { ...size, pixelRatio: 1 }, imageCache)
  return canvasToBlob(canvas, options.format, options.quality ?? 0.92)
}

export function copyImageBlob(blob: Promise<Blob>): Promise<void> {
  if (!navigator.clipboard?.write || typeof ClipboardItem === 'undefined') {
    return Promise.reject(new Error('当前浏览器无法复制图片，请使用下载'))
  }
  return navigator.clipboard.write([new ClipboardItem({ 'image/png': blob })])
}

export function downloadBlob(
  blob: Blob,
  filename = `li-pic-${Date.now()}.${blob.type === 'image/png' ? 'png' : 'jpg'}`,
): void {
  const url = URL.createObjectURL(blob)
  const anchor = document.createElement('a')
  anchor.href = url
  anchor.download = filename
  document.body.appendChild(anchor)
  anchor.click()
  anchor.remove()
  window.setTimeout(() => URL.revokeObjectURL(url), 60_000)
}
