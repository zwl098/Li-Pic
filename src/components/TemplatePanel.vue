<script setup lang="ts">
import { ref } from 'vue'
import type { CSSProperties } from 'vue'
import { ChevronRight } from '@lucide/vue'
import {
  CollapsibleContent,
  CollapsibleRoot,
  CollapsibleTrigger,
} from 'reka-ui'

import UiButton from '@/components/ui/UiButton.vue'
import { LAYOUT_TEMPLATES } from '@/core/layout'
import { useEditorStore } from '@/store/editor'
import type { LayoutSlot } from '@/types/editor'

const editor = useEditorStore()
const isExpanded = ref(true)
const templateGroups = Array.from({ length: 16 }, (_, index) => index + 1)
  .map((imageCount) => ({
    imageCount,
    templates: LAYOUT_TEMPLATES.filter(
      (template) => template.imageCount === imageCount,
    ),
  }))
  .filter((group) => group.templates.length > 0)

function slotPreviewStyle(targetSlot: LayoutSlot): CSSProperties {
  return {
    position: 'absolute',
    boxSizing: 'border-box',
    left: `${targetSlot.x * 100}%`,
    top: `${targetSlot.y * 100}%`,
    width: `${targetSlot.width * 100}%`,
    height: `${targetSlot.height * 100}%`,
    border: '2px solid #ffffff',
    backgroundColor: '#bfdbfe',
  }
}
</script>

<template>
  <CollapsibleRoot
    v-model:open="isExpanded"
    class="flex min-h-0 flex-col"
    as="section"
    aria-labelledby="template-title"
  >
    <div
      class="flex items-center justify-between transition"
      :class="isExpanded ? 'mb-4' : 'mb-0'"
    >
      <div>
        <h2 id="template-title" class="panel-title m-0">布局模板</h2>
        <p class="mb-0 mt-1 text-xs text-slate-400">选择图片排列方式</p>
      </div>
      <CollapsibleTrigger as-child>
        <UiButton
          variant="ghost"
          size="sm"
          :aria-label="isExpanded ? '收起布局模板' : '展开布局模板'"
        >
          <span>{{ LAYOUT_TEMPLATES.length }} 款</span>
          <ChevronRight
            :size="16"
            class="transition-transform"
            :class="isExpanded ? 'rotate-90' : ''"
          />
        </UiButton>
      </CollapsibleTrigger>
    </div>

    <CollapsibleContent
      id="template-options"
      class="template-options space-y-5 pb-2"
    >
      <section
        v-for="group in templateGroups"
        :key="group.imageCount"
        :aria-labelledby="`template-group-${group.imageCount}`"
      >
        <h3
          :id="`template-group-${group.imageCount}`"
          class="mb-2 mt-0 text-xs font-700 text-brand-600"
        >
          {{ group.imageCount }} 张图片
        </h3>

        <div class="grid grid-cols-3 gap-3">
          <button
            v-for="template in group.templates"
            :key="template.id"
            type="button"
            class="group aspect-square rounded-lg border bg-white p-1.5 outline-none transition focus:ring-3 focus:ring-brand-500/12"
            :class="
              editor.templateId === template.id
                ? 'border-brand-400 bg-brand-50 ring-2 ring-brand-500/12'
                : 'border-slate-100 hover:border-slate-300 hover:bg-slate-50'
            "
            :title="template.name"
            :aria-label="template.name"
            :aria-pressed="editor.templateId === template.id"
            @click="editor.setTemplate(template.id)"
          >
            <span
              class="relative block h-full w-full overflow-hidden rounded bg-slate-50"
            >
              <span
                v-for="targetSlot in template.slots"
                :key="targetSlot.id"
                :style="slotPreviewStyle(targetSlot)"
              ></span>
            </span>
          </button>
        </div>
      </section>
    </CollapsibleContent>
  </CollapsibleRoot>
</template>

<style scoped>
.template-options {
  transform-origin: top;
  animation: template-expand 160ms ease-out;
}

@keyframes template-expand {
  from {
    transform: translateY(-4px);
    opacity: 0;
  }

  to {
    transform: translateY(0);
    opacity: 1;
  }
}
</style>
