<script setup lang="ts">
import { LAYOUT_TEMPLATES } from '@/core/layout'
import { useEditorStore } from '@/store/editor'

const editor = useEditorStore()
</script>

<template>
  <section class="flex min-h-0 flex-col" aria-labelledby="template-title">
    <div class="mb-4 flex items-center justify-between">
      <div>
        <h2 id="template-title" class="panel-title m-0">布局模板</h2>
        <p class="mb-0 mt-1 text-xs text-slate-400">选择图片排列方式</p>
      </div>
      <span class="rounded-full bg-slate-100 px-2 py-1 text-xs text-slate-500">
        {{ LAYOUT_TEMPLATES.length }} 款
      </span>
    </div>

    <div class="grid grid-cols-2 gap-3 overflow-y-auto pb-2">
      <button
        v-for="template in LAYOUT_TEMPLATES"
        :key="template.id"
        type="button"
        class="group rounded-xl border bg-white p-2 text-left transition"
        :class="
          editor.templateId === template.id
            ? 'border-brand-500 ring-2 ring-brand-500/15'
            : 'border-slate-200 hover:border-slate-300'
        "
        :aria-pressed="editor.templateId === template.id"
        @click="editor.setTemplate(template.id)"
      >
        <span class="relative block aspect-square overflow-hidden rounded-lg bg-slate-100">
          <span
            v-for="targetSlot in template.slots"
            :key="targetSlot.id"
            class="absolute border border-white bg-slate-300 transition group-hover:bg-slate-400"
            :style="{
              left: `${targetSlot.x * 100}%`,
              top: `${targetSlot.y * 100}%`,
              width: `${targetSlot.width * 100}%`,
              height: `${targetSlot.height * 100}%`,
            }"
          />
        </span>
        <span class="mt-2 block truncate text-xs font-500 text-slate-600">
          {{ template.name }}
        </span>
      </button>
    </div>
  </section>
</template>
