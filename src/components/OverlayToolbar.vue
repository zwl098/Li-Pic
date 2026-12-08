<script setup lang="ts">
import { useEditorStore } from '@/store/editor'
import type { ShapeLayer, TextLayer } from '@/types/editor'

const props = defineProps<{ layer: TextLayer | ShapeLayer }>()
defineEmits<{ edit: [] }>()
const editor = useEditorStore()
function color(event: Event): void {
  const value = (event.target as HTMLInputElement).value
  if (props.layer.type === 'text') editor.updateTextLayer(props.layer.id, { color: value })
  else editor.updateShapeLayer(props.layer.id, { stroke: value })
}
function size(event: Event): void {
  const value = (event.target as HTMLInputElement).valueAsNumber
  if (!Number.isFinite(value)) return
  if (props.layer.type === 'text') editor.updateTextLayer(props.layer.id, { fontSize: Math.min(180, Math.max(12, value)) })
  else editor.updateShapeLayer(props.layer.id, { strokeWidth: Math.min(20, Math.max(0, value)) })
}
function font(event: Event): void {
  editor.updateTextLayer(props.layer.id, { fontFamily: (event.target as HTMLSelectElement).value })
}
</script>

<template>
  <div class="image-action-bar overlay-toolbar" role="toolbar" aria-label="标注样式">
    <template v-if="layer.type === 'text'">
      <button type="button" @click="$emit('edit')">编辑</button>
      <select aria-label="字体" :value="layer.fontFamily" @change="font">
        <option value="sans-serif">无衬线</option><option value="serif">衬线</option>
        <option value="monospace">等宽</option><option value="cursive">手写</option>
      </select>
      <input aria-label="字号" type="number" min="12" max="180" :value="Math.round(layer.fontSize)" @change="size" />
      <button type="button" :aria-pressed="layer.fontWeight === 700" @click="editor.updateTextLayer(layer.id, { fontWeight: layer.fontWeight === 700 ? 400 : 700 })">粗体</button>
      <button v-for="(label, align) in { left: '左', center: '中', right: '右' }" :key="align" type="button"
        :aria-label="label + '对齐'" :aria-pressed="layer.textAlign === align" @click="editor.updateTextLayer(layer.id, { textAlign: align })">{{ label }}</button>
    </template>
    <template v-else>
      <input aria-label="描边宽度" type="number" min="0" max="20" :value="layer.strokeWidth" @change="size" />
      <button type="button" :aria-pressed="layer.strokeStyle === 'dashed'" @click="editor.updateShapeLayer(layer.id, { strokeStyle: layer.strokeStyle === 'solid' ? 'dashed' : 'solid' })">虚线</button>
      <template v-if="layer.shape !== 'arrow'">
        <button type="button" :aria-pressed="layer.fillEnabled" @click="editor.updateShapeLayer(layer.id, { fillEnabled: !layer.fillEnabled })">填充</button>
        <input v-if="layer.fillEnabled" type="color" aria-label="填充颜色" :value="layer.fill" @input="editor.updateShapeLayer(layer.id, { fill: ($event.target as HTMLInputElement).value })" />
      </template>
    </template>
    <input type="color" :aria-label="layer.type === 'text' ? '文字颜色' : '描边颜色'" :value="layer.type === 'text' ? layer.color : layer.stroke" @input="color" />
    <button type="button" @click="editor.moveLayerOrder(layer.id, 'forward')">上移</button>
    <button type="button" @click="editor.moveLayerOrder(layer.id, 'backward')">下移</button>
    <button type="button" class="image-delete" @click="editor.removeLayer(layer.id)">删除</button>
  </div>
</template>
