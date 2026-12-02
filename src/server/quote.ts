import { quoteInterests } from '../site.ts'
import type { QuoteInterest } from '../site.ts'
import { pagePath } from '../routes.ts'
import { hasKey, parseEstimate } from '../estimate.ts'
import { urgencies } from '../pricing.config.ts'
import type { EstimateInput, Urgency } from '../pricing.config.ts'

export const turnstileAction = 'quote'
export type Quote = {
  name: string
  phone: string
  town: string
  email: string
  note: string
  urgency: Urgency | null
  estimate: EstimateInput | null
  token: string
  sourcePath: string
  landingPath: string
  interestService: QuoteInterest | null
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
  const name = clean('name', 100)
  const town = clean('town', 100)
  const phone = normalizePhone(clean('phone', 40) ?? '')
  const email = clean('email', 254, true)
  const note = clean('note', 800, true, true)
  const token = clean('token', 2048)
  const estimate = value.estimate === null ? null : parseEstimate(value.estimate)
  const urgency = estimate?.urgency ?? value.urgency
  const landingPath = pagePath(value.landingPath ?? '/')
  const sourcePath = pagePath(value.sourcePath ?? landingPath)
  const interest = quoteInterests.find(service => service.id === value.interestService)?.id ?? null
  if ((value.interestService != null && !interest) || !sourcePath || !landingPath || !name || !town || !phone || email === null || note === null || !token || value.privacy !== true
    || (email && !/^[^\s@<>(),;:"\\]+@(?:[a-z0-9](?:[a-z0-9-]*[a-z0-9])?\.)+[a-z]{2,63}$/i.test(email))
    || (value.estimate !== null && !estimate) || (urgency !== null && !hasKey(urgencies, urgency))) return null
  return { name, town, phone, email, note, token, estimate, urgency, sourcePath, landingPath, interestService: estimate ? null : interest }
}
