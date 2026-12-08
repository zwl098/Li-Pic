import { describe, expect, it } from 'vitest'
import { createPinia, setActivePinia } from 'pinia'
import { useEditorStore } from '@/store/editor'
import { restoreCanvasSettings } from '@/core/preferences'

describe('设置恢复', () => {
  it('恢复样式和水印，并丢弃不能跨会话恢复的图片地址', () => {
    setActivePinia(createPinia())
    const defaults = useEditorStore().canvas
    const next = restoreCanvasSettings({ ...defaults, gap: 25, backgroundColor: '#123456', backgroundImage: { url: 'blob:expired' },
      watermark: { ...defaults.watermark, enabled: true, text: 'Li Pic' } }, defaults)
    expect(next.gap).toBe(25)
    expect(next.backgroundImage).toBeNull()
    expect(next.watermark.text).toBe('Li Pic')
  })
  it('损坏或越界的设置回退并限制有效范围', () => {
    setActivePinia(createPinia())
    const defaults = useEditorStore().canvas
    const next = restoreCanvasSettings({ gap: -5, radius: 900, borders: [1, 2], ratioId: 'bad', backgroundColor: 'url(x)', watermark: { opacity: 5 } }, defaults)
    expect(next.gap).toBe(0)
    expect(next.radius).toBe(100)
    expect(next.ratioId).toBe('1:1')
    expect(next.backgroundColor).toBe('#ffffff')
    expect(next.watermark.opacity).toBe(1)
    expect(next.borders).toEqual([0, 0, 0, 0])
  })
})
