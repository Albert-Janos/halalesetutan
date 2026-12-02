import { conditions, pricing, urgencies } from './pricing.config.ts'
import type { EstimateInput, Extra } from './pricing.config.ts'

export const individualMessage = 'A pontos költségek meghatározásához személyes egyeztetés szükséges.'
export const formatFt = (amount: number) => new Intl.NumberFormat('hu-HU').format(amount) + ' Ft'

export const hasKey = <T extends object>(record: T, key: unknown): key is keyof T =>
  typeof key === 'string' && Object.hasOwn(record, key)

export function parseEstimate(value: unknown): EstimateInput | null {
  if (typeof value !== 'object' || value === null || Array.isArray(value)) return null
  const { service, area, zone, condition, urgency, extras } = value as Record<string, unknown>
  if ((service !== 'unknown' && !hasKey(pricing.services, service)) || !hasKey(pricing.areas, area)
    || !hasKey(pricing.zones, zone) || !hasKey(conditions, condition) || !hasKey(urgencies, urgency)
    || !Array.isArray(extras) || extras.length > 10 || !extras.every(extra => hasKey(pricing.extras, extra))) return null
  return { service, area, zone, condition, urgency, extras: [...new Set<Extra>(extras)].sort() }
}

export function estimatePrice(input: EstimateInput) {
  const service = input.service === 'unknown' ? null : pricing.services[input.service]
  const included: readonly Extra[] = hasKey(pricing.included, input.service) ? pricing.included[input.service] : []
  const extras = [...new Set(input.extras)].map(id => ({
    id, ...pricing.extras[id], included: included.includes(id),
  }))
  const area = pricing.areas[input.area]
  const travel = pricing.zones[input.zone].fee
  const individual = !service?.fixedRange || area.percent === null || travel === null || input.condition !== 'known'
    || extras.some(extra => !extra.included && extra.fee === null)
  const labor = !individual && service && area.percent !== null ? Math.ceil(service.from * area.percent / 100) : null
  const minimum = labor !== null && travel !== null
    ? labor + travel + extras.reduce((total, extra) => total + (extra.included ? 0 : (extra.fee ?? 0)), 0)
    : null
  const maximum = minimum === null ? null : Math.ceil(minimum * pricing.upperPercent / (100 * pricing.upperStep)) * pricing.upperStep
  return { version: pricing.version, starting: service?.from ?? null, labor, travel, extras, minimum, maximum, surcharges: pricing.surcharges }
}

export function estimateSummary(result: ReturnType<typeof estimatePrice>) {
  if (result.minimum !== null && result.maximum !== null) return `${formatFt(result.minimum)} – ${formatFt(result.maximum)}`
  return result.starting === null ? 'Egyedi ajánlat' : `Egyedi ajánlat · ${formatFt(result.starting)}-tól`
}
