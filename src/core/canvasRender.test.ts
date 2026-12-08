import { describe, expect, it, vi } from 'vitest'

import { renderScene } from '@/core/canvasRender'
import { ImageResourceCache } from '@/core/imageProcessor'
import { getTemplate } from '@/core/layout'
import type { RenderScene } from '@/types/editor'

function makeCanvas() {
  const context = {
    setTransform: vi.fn(), clearRect: vi.fn(), fillRect: vi.fn(), drawImage: vi.fn(),
    save: vi.fn(), restore: vi.fn(), beginPath: vi.fn(), roundRect: vi.fn(), clip: vi.fn(),
    moveTo: vi.fn(), lineTo: vi.fn(), stroke: vi.fn(), fillText: vi.fn(),
    translate: vi.fn(), rotate: vi.fn(), measureText: vi.fn(() => ({ width: 64 })),
  }
  const canvas = { width: 0, height: 0, getContext: () => context } as unknown as HTMLCanvasElement
  return { canvas, context }
}

function makeScene(): RenderScene {
  return {
    template: getTemplate('single'),
    assets: [],
    layers: [],
    canvas: {
      ratioId: '1:1', gap: 10, radius: 8, borders: [0, 0, 0, 0],
      backgroundColor: '#ffffff', backgroundImage: null,
      watermark: { enabled: false, text: '', fontSize: 20, opacity: 0.15, angle: -30, density: 'medium' },
    },
  }
}

describe('拼图渲染', () => {
  it('空槽出现于预览，实际输出只绘制画布背景', async () => {
    const preview = makeCanvas()
    const output = makeCanvas()
    const cache = new ImageResourceCache()
    const scene = makeScene()

    await renderScene(preview.canvas, scene, { width: 600, height: 600, showPlaceholders: true }, cache)
    await renderScene(output.canvas, scene, { width: 600, height: 600 }, cache)

    expect(preview.context.stroke).toHaveBeenCalledTimes(1)
    expect(output.context.stroke).not.toHaveBeenCalled()
    expect(output.context.fillRect).toHaveBeenCalledTimes(1)
    expect(output.context.fillRect).toHaveBeenCalledWith(0, 0, 600, 600)
  })

  it('先绘制背景图片，再绘制平铺水印', async () => {
    const { canvas, context } = makeCanvas()
    const cache = new ImageResourceCache()
    const image = {} as HTMLImageElement
    vi.spyOn(cache, 'get').mockResolvedValue(image)
    const scene = makeScene()
    scene.canvas.backgroundImage = { id: 'bg', name: 'bg.png', url: 'blob:bg', width: 800, height: 600, mimeType: 'image/png' }
    scene.canvas.watermark = { ...scene.canvas.watermark, enabled: true, text: 'Li Pic' }

    await renderScene(canvas, scene, { width: 600, height: 600 }, cache)

    expect(context.drawImage).toHaveBeenCalledWith(image, -100, 0, 800, 600)
    expect(context.rotate).toHaveBeenCalledWith(-Math.PI / 6)
    expect(context.fillText).toHaveBeenCalledWith('Li Pic', expect.any(Number), expect.any(Number))
    expect(context.drawImage).toHaveBeenCalledBefore(context.fillText)
  })
})
