import { beforeEach, describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'

import { useEditorStore } from '@/store/editor'
import type { ImageAsset, ImageLayer } from '@/types/editor'

function asset(id: string): ImageAsset {
  return {
    id,
    name: `${id}.jpg`,
    url: `blob:${id}`,
    width: 800,
    height: 600,
    mimeType: 'image/jpeg',
  }
}

describe('画布槽位图片操作', () => {
  beforeEach(() => setActivePinia(createPinia()))

  it('空画布导入时按数量匹配布局并保留标注', () => {
    const editor = useEditorStore()
    editor.addText('保留标注')
    editor.importAssets([asset('a'), asset('b'), asset('c')], 'slot-1')
    expect(editor.selectedTemplate.imageCount).toBe(3)
    expect(editor.layers.filter((item) => item.type === 'image')).toHaveLength(3)
    expect(editor.layers.some((item) => item.type === 'text')).toBe(true)
  })

  it('已有图片时导入不换布局，替换只作用于目标格，溢出保留素材', () => {
    const editor = useEditorStore()
    editor.importAssets([asset('a'), asset('b')])
    const template = editor.templateId
    editor.importAssets([asset('c'), asset('d')], 'slot-2')
    expect(editor.templateId).toBe(template)
    expect(editor.layers.filter((item) => item.type === 'image').map((item) => item.assetId)).toEqual(['a', 'c'])
    expect(editor.assets).toHaveLength(4)
    editor.removeLayer(editor.layers.find((item) => item.type === 'image')!.id)
    expect(editor.assets).toHaveLength(4)
  })

  it('超过16张时使用16格且所有图片保留在素材库', () => {
    const editor = useEditorStore()
    editor.importAssets(Array.from({ length: 18 }, (_, index) => asset(String(index))))
    expect(editor.selectedTemplate.imageCount).toBe(16)
    expect(editor.layers).toHaveLength(16)
    expect(editor.assets).toHaveLength(18)
  })

  it('重新选择当前预设可还原分割线，同时保留图片和裁切', () => {
    const editor = useEditorStore()
    editor.setTemplate('two-columns')
    editor.addAssets([asset('first'), asset('second')])
    const image = editor.layers.find((layer) => layer.type === 'image')!
    editor.updateImageTransform(image.id, { scale: 2, offsetX: .1 })
    const originalSlots = editor.selectedTemplate.slots.map((slot) => ({ ...slot }))
    editor.adjustTemplateSlots(originalSlots.map((slot, index) => index === 0
      ? { ...slot, width: .7 } : { ...slot, x: .7, width: .3 }))

    editor.setTemplate('two-columns')

    expect(editor.selectedTemplate.slots).toEqual(originalSlots)
    expect(editor.layers.filter((layer) => layer.type === 'image')).toMatchObject([
      { assetId: 'first', scale: 2, offsetX: .1 }, { assetId: 'second' },
    ])
  })

  it('将两个画布槽位中的图片互换', () => {
    const editor = useEditorStore()
    editor.setTemplate('two-columns')
    editor.addAssets([asset('first'), asset('second')])

    editor.moveImageBetweenSlots('slot-1', 'slot-2')

    const layers = editor.layers.filter(
      (layer): layer is ImageLayer => layer.type === 'image',
    )
    expect(layers.find((layer) => layer.slotId === 'slot-1')?.assetId).toBe('second')
    expect(layers.find((layer) => layer.slotId === 'slot-2')?.assetId).toBe('first')
  })

  it('使用素材图片替换指定槽位并重置变换', () => {
    const editor = useEditorStore()
    editor.setTemplate('two-columns')
    editor.addAssets([asset('first'), asset('second'), asset('replacement')])
    const target = editor.layers.find(
      (layer): layer is ImageLayer =>
        layer.type === 'image' && layer.slotId === 'slot-1',
    )!
    editor.updateImageTransform(target.id, {
      scale: 2,
      offsetX: 0.2,
      offsetY: 0.1,
    })

    editor.assignAssetToSlot('replacement', 'slot-1')

    expect(target.assetId).toBe('replacement')
    expect({
      scale: target.scale,
      offsetX: target.offsetX,
      offsetY: target.offsetY,
    }).toEqual({ scale: 1, offsetX: 0, offsetY: 0 })
  })

  it('新增图片只填充空槽位，不覆盖已有编排', () => {
    const editor = useEditorStore()
    editor.setTemplate('three-columns')
    editor.addAssets([asset('first'), asset('second')])
    editor.moveImageBetweenSlots('slot-1', 'slot-2')

    editor.addAssets([asset('third')])

    const layers = editor.layers.filter(
      (layer): layer is ImageLayer => layer.type === 'image',
    )
    expect(layers.find((layer) => layer.slotId === 'slot-1')?.assetId).toBe('second')
    expect(layers.find((layer) => layer.slotId === 'slot-2')?.assetId).toBe('first')
    expect(layers.find((layer) => layer.slotId === 'slot-3')?.assetId).toBe('third')
  })

  it('添加文字和形状图层并可统一清空', () => {
    const editor = useEditorStore()

    editor.addText('测试文字')
    editor.addShape('circle')

    expect(editor.layers.map((layer) => layer.type)).toEqual(['text', 'shape'])
    const shape = editor.layers[1]
    expect(shape?.type === 'shape' ? shape.fillEnabled : true).toBe(false)
    expect(shape?.type === 'shape' ? shape.strokeWidth : 0).toBe(2)
    expect(editor.selectedLayerId).toBe(editor.layers[1]?.id)

    editor.clearProject()
    expect(editor.layers).toHaveLength(0)
    expect(editor.selectedLayerId).toBeNull()
  })

  it('缩小布局时按当前画布顺序保留图片和裁切，其余图片留在素材库', () => {
    const editor = useEditorStore()
    editor.setTemplate('two-columns')
    editor.addAssets([asset('first'), asset('second')])
    editor.moveImageBetweenSlots('slot-2', 'slot-1')
    const imageId = editor.selectedLayerId!
    editor.updateImageTransform(imageId, { scale: 2, offsetX: 0.2 })

    editor.setTemplate('single')

    expect(editor.layers).toMatchObject([{ assetId: 'second', scale: 2, offsetX: 0.2 }])
    expect(editor.assets.map((item) => item.id)).toEqual(['first', 'second'])
  })

  it('清除内容时保留背景、水印和布局', () => {
    const editor = useEditorStore()
    editor.setTemplate('two-columns')
    editor.addAssets([asset('photo')])
    editor.updateCanvas({ backgroundImage: asset('background'), watermark: {
      ...editor.canvas.watermark,
      text: 'Li Pic',
      enabled: true,
    } })

    expect(editor.clearProject().map((item) => item.id)).toEqual(['photo'])
    expect(editor.templateId).toBe('two-columns')
    expect(editor.canvas.backgroundImage?.id).toBe('background')
    expect(editor.canvas.watermark.text).toBe('Li Pic')
  })

  it('移动、缩放和删除文字形状图层', () => {
    const editor = useEditorStore()
    editor.addText('可编辑文字')
    const layer = editor.layers[0]!

    editor.moveOverlayLayer(layer.id, 0.8, 0.9)
    editor.scaleOverlayLayer(layer.id, 1.5)

    expect(layer.x + layer.width).toBeLessThanOrEqual(1)
    expect(layer.y + layer.height).toBeLessThanOrEqual(1)
    expect(layer.type === 'text' ? layer.fontSize : 0).toBeGreaterThan(42)

    editor.removeLayer(layer.id)
    expect(editor.layers).toHaveLength(0)
    expect(editor.selectedLayerId).toBeNull()
  })

  it('更新文字形状样式、旋转和图层顺序', () => {
    const editor = useEditorStore()
    editor.addText('标题')
    editor.addShape('rectangle')
    const text = editor.layers[0]!
    const shape = editor.layers[1]!

    editor.updateTextLayer(text.id, {
      color: '#ff0000',
      fontSize: 72,
      fontWeight: 700,
      textAlign: 'left',
    })
    editor.updateShapeLayer(shape.id, {
      fill: '#00ff00',
      fillEnabled: true,
      opacity: 0.8,
      strokeWidth: 6,
      strokeStyle: 'dashed',
    })
    editor.updateLayerRotation(shape.id, 45)
    editor.moveLayerOrder(shape.id, 'backward')

    expect(text.type === 'text' ? text.fontSize : 0).toBe(72)
    expect(shape.type === 'shape' ? shape.opacity : 0).toBe(0.8)
    expect(shape.type === 'shape' ? shape.strokeStyle : '').toBe('dashed')
    expect(shape.rotate).toBe(45)
    expect(editor.layers.map((layer) => layer.id)).toEqual([shape.id, text.id])
  })
})
