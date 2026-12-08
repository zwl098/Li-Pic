import {
  defineConfig,
  presetAttributify,
  presetIcons,
  presetUno,
  transformerDirectives,
} from 'unocss'

export default defineConfig({
  presets: [presetUno(), presetAttributify(), presetIcons()],
  transformers: [transformerDirectives()],
  theme: {
    colors: {
      brand: {
        50: '#eff6ff',
        100: '#dbeafe',
        200: '#bfdbfe',
        300: '#93c5fd',
        400: '#60a5fa',
        500: '#3b82f6',
        600: '#2563eb',
        700: '#1d4ed8',
        800: '#1e40af',
        900: '#1e3a8a',
      },
      ui: {
        bg: 'var(--ui-bg)',
        surface: 'var(--ui-surface)',
        text: 'var(--ui-text)',
        muted: 'var(--ui-muted)',
        border: 'var(--ui-border)',
        'border-hover': 'var(--ui-border-hover)',
        focus: 'var(--ui-focus)',
      },
    },
  },
  shortcuts: {
    'panel-title': 'text-sm font-600 text-slate-800',
    'control-label': 'text-xs font-600 tracking-wide text-slate-500',
    'ui-control':
      'h-9 rounded-lg border border-ui-border bg-ui-surface text-sm text-slate-700 outline-none transition focus:border-brand-400 focus:ring-3 focus:ring-ui-focus disabled:cursor-not-allowed disabled:bg-slate-50 disabled:text-slate-400',
    'icon-button':
      'inline-flex h-9 items-center justify-center rounded-lg border border-ui-border bg-ui-surface px-3 text-sm font-500 text-slate-600 outline-none transition hover:border-ui-border-hover hover:bg-slate-50 hover:text-slate-800 focus:ring-3 focus:ring-ui-focus disabled:cursor-not-allowed disabled:opacity-45',
  },
})
