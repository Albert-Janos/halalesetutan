import { pagePath } from '../routes.ts'
import { hasKey, parseEstimate, quantity } from '../estimate.ts'
import { combinedFlow, removal, resolveServices, surfaces, urgencies } from '../pricing.config.ts'
import type { EstimateInput, Urgency } from '../pricing.config.ts'

export const turnstileAction = 'quote'
export type Quote = {
  kind: "service" | "callback"
  name: string
  address: string
  timing: string
  step: number | null
  progress: { surface: number | null; removal: number | null }
  phone: string
  town: string
  email: string
  note: string
  urgency: Urgency | null
  estimate: EstimateInput | null
  token: string
  sourcePath: string
  landingPath: string
}

export function normalizePhone(value: string) {
  if (!/^\+?[\d ().-]+$/.test(value)) return null
  const digits = value.replace(/\D/g, '')
  if (value.startsWith('+')) return /^[1-9]\d{7,14}$/.test(digits) && (!digits.startsWith('36') || /^36[1-9]\d{7,8}$/.test(digits)) ? '+' + digits : null
  if (digits.startsWith('00')) return normalizePhone('+' + digits.slice(2))
  const national = digits.startsWith('06') || /^36\d{8,9}$/.test(digits) ? digits.slice(2) : digits
  return /^[1-9]\d{7,8}$/.test(national) ? '+36' + national : null
}

export function parseQuote(value: Record<string, unknown>): Quote | null {
  const clean = (key: string, limit: number, optional = false, multiline = false) => {
    const field = value[key]
    if (typeof field !== 'string' || field.length > limit) return null
    if ((multiline ? /[\x00-\x08\x0B\x0C\x0E-\x1F\x7F]/ : /[\x00-\x1F\x7F]/).test(field)) return null
    return field.trim() || (optional ? '' : null)
  }
  const kind = value.kind
  if (kind !== 'service' && kind !== 'callback') return null
  const callback = kind === 'callback'
  const name = clean('name', 100)
  const town = callback ? '' : clean('town', 100)
  const address = callback ? '' : clean('address', 200, true)
  const timing = callback ? '' : clean('timing', 120, true)
  const phone = normalizePhone(clean('phone', 40) ?? '')
  const email = callback ? '' : clean('email', 254)
  const note = callback ? '' : clean('note', 800, true, true)
  const token = clean('token', 2048)
  const interest = resolveServices(value.interestService)
  const estimate = value.estimate === null && callback
    ? { services: interest, amounts: {}, zone: null, floor: null, lift: null }
    : parseEstimate(value.estimate, callback)
  const rawProgress = callback ? value.progress : undefined
  const provisional = rawProgress && typeof rawProgress === 'object' && !Array.isArray(rawProgress)
    ? rawProgress as Record<string, unknown> : {}
  const flow = combinedFlow(estimate?.services ?? [])
  const allowed = [...flow.work, ...flow.extras]
  const progress = {
    surface: surfaces.some(id => allowed.includes(id)) ? quantity(provisional.surface) : null,
    removal: removal.some(id => allowed.includes(id)) ? quantity(provisional.removal) : null,
  }
  const urgency = callback ? null : value.urgency
  const step = value.step
  const sourcePath = pagePath(value.sourcePath)
  const landingPath = pagePath(value.landingPath)
  if ((value.interestService != null && !interest.length) || !sourcePath || !landingPath || !name || town === null || !phone || email === null ||
    note === null || address === null || timing === null || !token || !estimate || value.privacy !== true ||
    (!callback && !/^[^\s@<>(),;:"\\]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i.test(email)) ||
    (urgency !== null && !hasKey(urgencies, urgency)) ||
    (step !== null && (typeof step !== 'number' || !Number.isInteger(step) || step < 1 || step > 6))) return null
  return { kind, name, town, address, timing, phone, email, note, token, estimate, urgency, sourcePath, landingPath, step, progress }
}
