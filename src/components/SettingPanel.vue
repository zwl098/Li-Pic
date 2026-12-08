<script setup lang="ts">
import { computed, ref, watch } from 'vue'
import { Clipboard, Download, RotateCcw } from '@lucide/vue'
import { toast } from 'vue-sonner'

import LayerSettingPanel from '@/components/LayerSettingPanel.vue'
import { copyImageBlob, createExportBlob, downloadBlob } from '@/core/export'
import { imageResourceCache, processImageFiles, releaseImageAssets } from '@/core/imageProcessor'
import { CANVAS_RATIOS, createCustomRatioId, getCanvasRatio } from '@/core/layout'
import { useEditorStore } from '@/store/editor'
import type { ImageAsset, WatermarkSettings } from '@/types/editor'

const editor = useEditorStore()
const customWidth = ref<number | ''>('')
const customHeight = ref<number | ''>('')
const backgroundInput = ref<HTMLInputElement>()
const loadingBackground = ref(false)
const exporting = ref(false)
const stylesOpen = ref(false)
const advancedOpen = ref(false)
const formats = [
  { id: 'high', label: '高清JPG', format: 'image/jpeg', quality: 0.92 },
  { id: 'standard', label: '标准JPG', format: 'image/jpeg', quality: 0.76 },
  { id: 'png', label: '无损PNG', format: 'image/png', quality: 1 },
] as const
const exportFormat = computed({ get: () => editor.exportFormat, set: (value) => { editor.exportFormat = value } })
const basicRatios = CANVAS_RATIOS.slice(0, 6)
const printRatios = [
  { id: '2:3', name: '6寸' }, { id: '3:2', name: '6寸横' },
  { id: '5:7', name: '7寸' }, { id: '7:5', name: '7寸横' },
  { id: '4:5', name: '8寸' }, { id: '5:4', name: '8寸横' },
  { id: '210:297', name: 'A4' }, { id: '297:210', name: 'A4横' },
]
const wideRatios = CANVAS_RATIOS.filter(({ id }) => id === '21:9' || id === '9:21')
const densityOptions = [
  { id: 'sparse', label: '稀疏' }, { id: 'medium', label: '中等' }, { id: 'dense', label: '密集' },
] as const
const borders = ['上', '右', '下', '左']
const hasOverlay = computed(() => editor.layers.some((layer) => layer.id === editor.selectedLayerId && layer.type !== 'image'))

watch(() => editor.canvas.ratioId, (ratioId) => {
  if (ratioId.startsWith('custom:')) {
    const ratio = getCanvasRatio(ratioId)
    customWidth.value = ratio.width
    customHeight.value = ratio.height
  }
}, { immediate: true })

function setRatio(ratioId: string): void {
  editor.updateCanvas({ ratioId })
}

function applyCustomRatio(): void {
  if (Number(customWidth.value) > 0 && Number(customHeight.value) > 0) {
    setRatio(createCustomRatioId(Number(customWidth.value), Number(customHeight.value)))
  }
}

function setBorder(index: number, event: Event): void {
  const input = event.target as HTMLInputElement
  const values = [...editor.canvas.borders] as typeof editor.canvas.borders
  values[index] = Math.min(200, Math.max(0, Math.round(input.valueAsNumber || 0)))
  input.value = String(values[index])
  editor.updateCanvas({ borders: values })
}

function setStyleSetting(key: 'gap' | 'radius', event: Event): void {
  editor.updateCanvas({ [key]: (event.target as HTMLInputElement).valueAsNumber })
}

function setWatermark(patch: Partial<WatermarkSettings>): void {
  editor.updateCanvas({ watermark: { ...editor.canvas.watermark, ...patch } })
}

function setWatermarkNumber(key: 'fontSize' | 'opacity' | 'angle', event: Event): void {
  setWatermark({ [key]: (event.target as HTMLInputElement).valueAsNumber })
}

function disposeBackground(background: ImageAsset | null): void {
  if (!background) return
  imageResourceCache.delete(background.url)
  releaseImageAssets([background])
}

async function loadBackground(event: Event): Promise<void> {
  const input = event.target as HTMLInputElement
  const file = input.files?.[0]
  input.value = ''
  if (!file) return

  loadingBackground.value = true
  try {
    const [backgroundImage] = await processImageFiles([file])
    if (!backgroundImage) return
    const previous = editor.canvas.backgroundImage
    editor.updateCanvas({ backgroundImage })
    disposeBackground(previous)
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '背景图片读取失败')
  } finally {
    loadingBackground.value = false
  }
}

function clearBackground(): void {
  const previous = editor.canvas.backgroundImage
  editor.updateCanvas({ backgroundImage: null })
  disposeBackground(previous)
}

function resetSettings(): void {
  const previous = editor.canvas.backgroundImage
  editor.resetCanvas()
  disposeBackground(previous)
  customWidth.value = ''
  customHeight.value = ''
  exportFormat.value = 'high'
}

async function exportImage(copy: boolean): Promise<void> {
  exporting.value = true
  try {
    const { assets, layers, canvas } = editor.snapshot()
    const format = formats.find((entry) => entry.id === exportFormat.value)!
    const blob = createExportBlob(
      { template: editor.selectedTemplate, assets, layers, canvas },
      imageResourceCache,
      { format: copy ? 'image/png' : format.format, quality: format.quality },
    )
    if (copy) {
      try {
        await copyImageBlob(blob)
      } catch (error) {
        await blob.catch(() => undefined)
        throw error
      }
    } else {
      downloadBlob(await blob)
    }
    toast.success(copy ? '图片已复制到剪贴板' : '图片已下载')
  } catch (error) {
    toast.error(error instanceof Error ? error.message : '图片导出失败')
  } finally {
    exporting.value = false
  }
}
</script>

<template>
  <div class="settings-content">
    <div v-if="hasOverlay" class="layer-settings"><LayerSettingPanel /></div>
    <section class="settings-group ratio-group">
      <button type="button" class="photo-button outline reset-settings" aria-label="恢复默认设置"
        title="恢复默认设置" :disabled="loadingBackground" @click="resetSettings">
        <RotateCcw :size="16" />
      </button>
      <details open>
        <summary>画布设置</summary>
        <div class="settings-body">
          <div class="setting-grid" aria-label="常用比例" role="group">
            <button v-for="ratio in basicRatios" :key="ratio.id" type="button" class="photo-button"
              :aria-pressed="editor.canvas.ratioId === ratio.id" @click="setRatio(ratio.id)">{{ ratio.label }}</button>
            <span class="print-label">打印尺寸</span>
            <button v-for="ratio in printRatios" :key="ratio.id" type="button" class="photo-button print-ratio"
              :aria-pressed="editor.canvas.ratioId === ratio.id" @click="setRatio(ratio.id)">
              {{ ratio.id }}<small>{{ ratio.name }}</small>
            </button>
          </div>
          <form class="custom-ratio" @submit.prevent="applyCustomRatio">
            <span>自定义比例</span>
            <div>
              <input v-model.number="customWidth" type="number" min="1" max="10000" placeholder="宽"
                aria-label="自定义宽度比例" @change="applyCustomRatio" />
              <span aria-hidden="true">:</span>
              <input v-model.number="customHeight" type="number" min="1" max="10000" placeholder="高"
                aria-label="自定义高度比例" @change="applyCustomRatio" />
            </div>
          </form>
          <details class="extra-ratios">
            <summary>更多比例</summary>
            <div class="setting-grid" aria-label="超宽和超高比例" role="group">
              <button v-for="ratio in wideRatios" :key="ratio.id" type="button" class="photo-button"
                :aria-pressed="editor.canvas.ratioId === ratio.id" @click="setRatio(ratio.id)">{{ ratio.label }}</button>
            </div>
          </details>
        </div>
      </details>
    </section>

    <details class="settings-group" :open="stylesOpen" @toggle="stylesOpen = ($event.target as HTMLDetailsElement).open">
      <summary>样式调整</summary>
      <div class="settings-body">
        <span>边框（上 / 右 / 下 / 左）px</span>
        <div class="border-inputs">
          <input v-for="(side, index) in borders" :key="side" type="number" min="0" max="200"
            :value="editor.canvas.borders[index]" :aria-label="side + '边距'" @change="setBorder(index, $event)" />
        </div>
        <label class="range-field">间距 <output>{{ editor.canvas.gap }} px</output>
          <input type="range" min="0" max="80" :value="editor.canvas.gap" @input="setStyleSetting('gap', $event)" />
        </label>
        <label class="range-field">圆角 <output>{{ editor.canvas.radius }} px</output>
          <input type="range" min="0" max="100" :value="editor.canvas.radius" @input="setStyleSetting('radius', $event)" />
        </label>
        <label class="color-field">背景颜色
          <input type="color" :value="editor.canvas.backgroundColor"
            @input="editor.updateCanvas({ backgroundColor: ($event.target as HTMLInputElement).value })" />
        </label>
        <span>背景图片</span>
        <div class="background-actions">
          <input ref="backgroundInput" type="file" accept="image/*" hidden @change="loadBackground" />
          <button type="button" class="photo-button" :disabled="loadingBackground" @click="backgroundInput?.click()">上传图片</button>
          <button type="button" class="photo-button outline" :disabled="loadingBackground || !editor.canvas.backgroundImage"
            @click="clearBackground">移除图片</button>
        </div>
        <span v-if="editor.canvas.backgroundImage" class="background-name">{{ editor.canvas.backgroundImage.name }}</span>
      </div>
    </details>

    <details class="settings-group" :open="advancedOpen" @toggle="advancedOpen = ($event.target as HTMLDetailsElement).open">
      <summary>高级配置</summary>
      <div class="settings-body">
        <label class="color-field">启用图片水印
          <input type="checkbox" :checked="editor.canvas.watermark.enabled"
            @change="setWatermark({ enabled: ($event.target as HTMLInputElement).checked })" />
        </label>
        <fieldset :disabled="!editor.canvas.watermark.enabled">
          <label class="text-field">水印文字
            <input type="text" maxlength="80" placeholder="输入水印文字" :value="editor.canvas.watermark.text"
              @input="setWatermark({ text: ($event.target as HTMLInputElement).value })" />
          </label>
          <label class="range-field">字号 <output>{{ editor.canvas.watermark.fontSize }} px</output>
            <input type="range" min="10" max="96" :value="editor.canvas.watermark.fontSize" @input="setWatermarkNumber('fontSize', $event)" />
          </label>
          <label class="range-field">透明度 <output>{{ editor.canvas.watermark.opacity }}</output>
            <input type="range" min="0" max="1" step="0.01" :value="editor.canvas.watermark.opacity"
              @input="setWatermarkNumber('opacity', $event)" />
          </label>
          <label class="range-field">旋转角度 <output>{{ editor.canvas.watermark.angle }}°</output>
            <input type="range" min="-90" max="90" :value="editor.canvas.watermark.angle" @input="setWatermarkNumber('angle', $event)" />
          </label>
          <span>水印密度</span>
          <div class="setting-grid" role="group" aria-label="水印密度">
            <button v-for="option in densityOptions" :key="option.id" type="button" class="photo-button"
              :aria-pressed="editor.canvas.watermark.density === option.id" @click="setWatermark({ density: option.id })">{{ option.label }}</button>
          </div>
        </fieldset>
      </div>
    </details>

    <details class="settings-group" open>
      <summary>导出设置</summary>
      <div class="settings-body">
        <span>图片质量</span>
        <div class="setting-grid" role="group" aria-label="图片质量">
          <button v-for="format in formats" :key="format.id" type="button" class="photo-button"
            :aria-pressed="exportFormat === format.id" @click="exportFormat = format.id">{{ format.label }}</button>
        </div>
        <div class="export-actions">
          <button type="button" class="photo-button outline" :disabled="exporting" @click="exportImage(true)">
            <Clipboard :size="17" />复制到剪贴板
          </button>
          <button type="button" class="photo-button primary" :disabled="exporting" @click="exportImage(false)">
            <Download :size="17" />下载图片
          </button>
        </div>
      </div>
    </details>
  </div>
</template>
