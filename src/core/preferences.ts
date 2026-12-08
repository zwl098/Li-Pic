import type { CanvasSettings } from '@/types/editor'
import { getCanvasRatio } from '@/core/layout'

export const PREFERENCES_KEY = 'li-pic-preferences-v1'
export function restoreCanvasSettings(value: unknown, defaults: CanvasSettings): CanvasSettings {
  if (!value || typeof value !== 'object') return defaults
  const data = value as Record<string, unknown>
  const numeric = (value: unknown, fallback: number, min: number, max: number) => typeof value === 'number' && Number.isFinite(value) ? Math.max(min, Math.min(max, value)) : fallback
  const color = typeof data.backgroundColor === 'string' && /^#[\da-f]{6}$/i.test(data.backgroundColor) ? data.backgroundColor : defaults.backgroundColor
  const watermark = data.watermark && typeof data.watermark === 'object' ? data.watermark as Record<string, unknown> : {}
  const borders = Array.isArray(data.borders) && data.borders.length === 4 ? data.borders.map((value) => numeric(value, 0, 0, 200)) as CanvasSettings['borders'] : defaults.borders
  return { ...defaults, ratioId: typeof data.ratioId === 'string' ? getCanvasRatio(data.ratioId).id : defaults.ratioId,
    gap: numeric(data.gap, defaults.gap, 0, 100), radius: numeric(data.radius, defaults.radius, 0, 100), borders,
    backgroundColor: color, backgroundImage: null,
    watermark: { enabled: typeof watermark.enabled === 'boolean' ? watermark.enabled : defaults.watermark.enabled,
      text: typeof watermark.text === 'string' ? watermark.text.slice(0, 100) : defaults.watermark.text,
      fontSize: numeric(watermark.fontSize, defaults.watermark.fontSize, 1, 180),
      opacity: numeric(watermark.opacity, defaults.watermark.opacity, 0, 1),
      angle: numeric(watermark.angle, defaults.watermark.angle, -180, 180),
      density: watermark.density === 'sparse' || watermark.density === 'medium' || watermark.density === 'dense' ? watermark.density : defaults.watermark.density } }
}
