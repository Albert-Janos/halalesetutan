import { combinedFlow, flows, items, parseServices, pricing, removal, resolveServices } from './pricing.config.ts'
import type { EstimateInput, Item } from './pricing.config.ts'

export const formatFt = (value: number) => new Intl.NumberFormat('hu-HU').format(value) + ' Ft'
export const formatQuantity = (value: number) => new Intl.NumberFormat('hu-HU', { maximumFractionDigits: 2 }).format(value)
export const grossPrice = (net: number) => net + Math.round(net * pricing.vatPercent / 100)
export const hasKey = <T extends object>(record: T, key: unknown): key is keyof T =>
  typeof key === 'string' && Object.hasOwn(record, key)
export function unitLabel(item: Item) {
  const definition = items[item]
  return 'block' in definition ? `megkezdett ${definition.block} m²` : definition.unit
}
export const needsRemoval = (amounts: EstimateInput['amounts']) => removal.some(id => (amounts[id] ?? 0) > 0)

const record = (value: unknown): value is Record<string, unknown> => !!value && typeof value === 'object' && !Array.isArray(value)

export function quantity(value: unknown, integer = false, max = 10000) {
  if (typeof value !== 'number' && (typeof value !== 'string' || !/^\d{1,5}(?:[.,]\d{1,2})?$/.test(value.trim()))) return null
  const n = typeof value === 'number' ? value : Number(value.trim().replace(',', '.'))
  return Number.isFinite(n) && n >= 0 && n <= max && (integer ? Number.isInteger(n) : Math.abs(n * 100 - Math.round(n * 100)) < 1e-8) ? n : null
}

// Work in hundredths when checking or splitting decimal quantities.
export function remainingQuantity(total: number, parts: readonly number[]) {
  return (Math.round(total * 100) - parts.reduce((sum, part) => sum + Math.round(part * 100), 0)) / 100
}

export function splitSurface(total: number, fluids: number): EstimateInput['amounts'] | null {
  const ordinary = remainingQuantity(total, [fluids])
  return ordinary < 0 ? null : { surface: ordinary, fluidSurface: fluids }
}

export function splitRemoval(total: number, normal: number, contaminated: number, fluids: number): EstimateInput['amounts'] | null {
  return remainingQuantity(total, [normal, contaminated, fluids]) === 0 ? { normal, contaminated, fluids } : null
}

export function parseEstimate(value: unknown, partial = false): EstimateInput | null {
  if (!record(value) || !record(value.amounts)) return null
  const { service, zone, floor, lift } = value
  const services = Object.hasOwn(value, 'services')
    ? (Object.hasOwn(value, 'service') ? null : parseServices(value.services))
    : service === null && partial ? [] : hasKey(flows, service) || service === 'teljes-koru' ? resolveServices(service) : null
  if (!services || (!partial && !services.length)) return null
  if (!(partial && (zone === null || zone === 'outside')) && !hasKey(pricing.zones, zone)) return null
  const { work, extras } = combinedFlow(services)
  const allowed = [...work, ...extras]
  const amounts: EstimateInput['amounts'] = {}
  if (Object.keys(value.amounts).some(id => !hasKey(items, id) || !allowed.includes(id))) return null
  for (const id of Object.keys(items) as Item[]) {
    if (!Object.hasOwn(value.amounts, id)) continue
    const amount = quantity(value.amounts[id])
    if (amount === null) return null
    if (amount > 0) amounts[id] = amount
  }
  if (!partial && !Object.keys(amounts).length) return null
  if (floor !== null && quantity(floor, true, 100) === null) return null
  if (lift !== null && typeof lift !== 'boolean') return null
  const moving = needsRemoval(amounts)
  if (!partial && moving && (floor === null || (Number(floor) > 0 && lift === null))) return null
  return {
    services, amounts, zone: zone as EstimateInput['zone'],
    floor: moving && floor !== null ? Number(floor) : null,
    lift: moving && Number(floor) > 0 ? lift as boolean | null : null,
  }
}

export function estimatePrice(input: EstimateInput) {
  const { extras: optional } = combinedFlow(input.services)
  const fees = (Object.keys(items) as Item[]).flatMap(id => {
    const amount = input.amounts[id] ?? 0
    if (!amount) return []
    const item = items[id]
    const billed = 'block' in item ? Math.ceil(Math.round(amount * 100) / (item.block * 100)) : amount
    return [{ id, label: item.label, quantity: amount, unit: item.unit, billed, billingUnit: unitLabel(id), unitNet: item.net, net: Math.round(billed * item.net), extra: optional.includes(id) }]
  })
  const material = input.amounts.fluidSurface ? Number(pricing.materialHandlingNet) : 0
  const work = fees.filter(fee => !fee.extra).reduce((sum, fee) => sum + fee.net, 0)
  const extras = fees.filter(fee => fee.extra).reduce((sum, fee) => sum + fee.net, material)
  const floor = needsRemoval(input.amounts) && input.lift === false ? (input.floor ?? 0) * pricing.floorNet : 0
  const travel = fees.length && hasKey(pricing.zones, input.zone) ? pricing.zones[input.zone].net : 0
  const net = work + extras + floor + travel
  const gross = grossPrice(net)
  return { version: pricing.version, fees, material, work, extras, floor, travel, net, vatPercent: pricing.vatPercent, vat: gross - net, gross }
}
export type Estimate = ReturnType<typeof estimatePrice>
export function lineDescription(line: Estimate['fees'][number]) {
  const amount = `${formatQuantity(line.quantity)} ${line.unit}`
  const block = line.billingUnit === line.unit ? '' : ` (${line.billed} megkezdett egység)`
  return `${amount}${block} × ${formatFt(line.unitNet)}/${line.billingUnit} = ${formatFt(line.net)}`
}
