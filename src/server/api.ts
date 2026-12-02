import { estimatePrice, parseEstimate } from '../estimate.ts'
import { pricing } from '../pricing.config.ts'
import { site } from '../site.ts'
import { parseQuote, turnstileAction } from './quote.ts'
import { quoteEmails } from './email.ts'
import { duplicateWindow } from './store.ts'
import type { RequestStore } from './store.ts'

export interface QuoteEnv {
  RESEND_API_KEY?: string
  QUOTE_FROM_EMAIL?: string
  TURNSTILE_SECRET_KEY?: string
  TURNSTILE_HOSTNAME?: string
  QUOTE_HMAC_SECRET?: string
  QUOTE_PRIVACY_VERSION?: string
}

export const invalid = 'Ellenőrizze a megadott adatokat és az adatkezelési jelölést.'
export const unavailable = 'Az online ajánlatkérés jelenleg nem elérhető. Kérjük, hívjon bennünket.'
const failed = 'Az ajánlatkérés beérkezését nem tudtuk megerősíteni. Kérjük, hívjon bennünket.'

const json = (body: object, status = 200) => Response.json(body, {
  status,
  headers: { 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'X-Robots-Tag': 'noindex', 'Referrer-Policy': 'no-referrer' },
})
const error = (status: number, message: string) => json({ message }, status)

async function bodyOf(request: Request, limit: number) {
  if (request.method !== 'POST') return error(405, 'Csak POST kérés fogadható.')
  if (request.headers.get('origin') !== new URL(request.url).origin) return error(403, 'Érvénytelen forrás.')
  if (request.headers.get('content-type')?.split(';')[0].trim().toLowerCase() !== 'application/json') {
    return error(415, 'JSON kérés szükséges.')
  }
  if (Number(request.headers.get('content-length')) > limit) return error(413, 'Túl hosszú kérés.')
  const reader = request.body?.getReader()
  if (!reader) return error(400, invalid)
  const decoder = new TextDecoder('utf-8', { fatal: true })
  let size = 0
  let text = ''
  try {
    while (true) {
      const { done, value } = await reader.read()
      if (done) break
      size += value.byteLength
      if (size > limit) {
        void reader.cancel().catch(() => {})
        return error(413, 'Túl hosszú kérés.')
      }
      text += decoder.decode(value, { stream: true })
    }
    const value: unknown = JSON.parse(text + decoder.decode())
    if (typeof value !== 'object' || value === null || Array.isArray(value)) return error(400, invalid)
    return value as Record<string, unknown>
  } catch {
    return error(400, invalid)
  } finally {
    reader.releaseLock()
  }
}

export async function estimateEndpoint(request: Request) {
  const body = await bodyOf(request, 4096)
  if (body instanceof Response) return body
  const estimate = parseEstimate(body)
  return estimate ? json(estimatePrice(estimate)) : error(400, 'Ellenőrizze a kalkuláció adatait.')
}

const encoder = new TextEncoder()
async function fingerprint(secret: string, value: string) {
  const key = await crypto.subtle.importKey('raw', encoder.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign'])
  const hash = await crypto.subtle.sign('HMAC', key, encoder.encode(value))
  return Array.from(new Uint8Array(hash), byte => byte.toString(16).padStart(2, '0')).join('')
}

export async function quoteEndpoint(
  request: Request,
  env: QuoteEnv,
  store: RequestStore | undefined,
  ip: string | null,
  transport: typeof fetch = fetch,
  date = new Date(),
) {
  const body = await bodyOf(request, 8192)
  if (body instanceof Response) return body
  const quote = parseQuote(body)
  if (!quote || body.website !== '') return error(400, invalid)
  if (quote.kind === 'service' && quote.estimate) {
    const current = estimatePrice(quote.estimate)
    if (body.priceVersion !== pricing.version || body.approvedGross !== current.gross) {
      return json({ message: 'A becslés frissült. Kérjük, ellenőrizze és hagyja jóvá újra a bruttó összeget.', estimate: current }, 409)
    }
  }
  const { RESEND_API_KEY, QUOTE_FROM_EMAIL, TURNSTILE_SECRET_KEY, TURNSTILE_HOSTNAME, QUOTE_HMAC_SECRET, QUOTE_PRIVACY_VERSION } = env
  if (!RESEND_API_KEY || !QUOTE_FROM_EMAIL || !/^[^\s<>@]+@[^\s<>@]+\.[^\s<>@]+$/.test(QUOTE_FROM_EMAIL)
    || /@(?:gmail|googlemail)\.com$/i.test(QUOTE_FROM_EMAIL)
    || !TURNSTILE_SECRET_KEY || !TURNSTILE_HOSTNAME || !QUOTE_HMAC_SECRET || QUOTE_HMAC_SECRET.length < 32
    || !QUOTE_PRIVACY_VERSION || !store || !ip) return error(503, unavailable)
  const now = Math.floor(date.getTime() / 1000)
  try {
    const rateKey = 'ip:' + await fingerprint(QUOTE_HMAC_SECRET, ip)
    if (await store.rate(rateKey, now) > 5) return error(429, 'Túl sok próbálkozás. Kérjük, várjon néhány percet, vagy hívjon bennünket.')
    const { token, sourcePath: _sourcePath, landingPath: _landingPath, step: _step, ...data } = quote
    const verification = await transport('https://challenges.cloudflare.com/turnstile/v0/siteverify', {
      method: 'POST',
      body: new URLSearchParams({ secret: TURNSTILE_SECRET_KEY, response: token, remoteip: ip }),
      signal: AbortSignal.timeout(6000),
    })
    if (!verification.ok) return error(503, unavailable)
    const challenge = await verification.json()
    if (challenge.success !== true || challenge.hostname !== TURNSTILE_HOSTNAME || challenge.action !== turnstileAction) {
      return error(422, 'A biztonsági ellenőrzés sikertelen. Kérjük, próbálja újra.')
    }
    const hash = 'quote:' + await fingerprint(QUOTE_HMAC_SECRET, JSON.stringify(data))
    if (!await store.reserve(hash, now)) return error(409, 'Ezzel a tartalommal nemrég már indítottak beküldést. Ha bizonytalan a beérkezésben, kérjük, hívjon bennünket.')
    const id = crypto.randomUUID()
    const { business, customer } = quoteEmails(quote, id, date, QUOTE_PRIVACY_VERSION)
    const send = (kind: string, content: object) => transport('https://api.resend.com/emails', {
      method: 'POST',
      headers: { Authorization: 'Bearer ' + RESEND_API_KEY, 'Content-Type': 'application/json', 'Idempotency-Key': id + '/' + kind },
      body: JSON.stringify({ from: QUOTE_FROM_EMAIL, ...content }),
      signal: AbortSignal.timeout(7000),
    })
    const submitted = await send('business', { ...business, to: [site.email], ...(quote.email ? { reply_to: quote.email } : {}) })
    if (!submitted.ok) {
      if ([400, 401, 403, 404, 422, 429].includes(submitted.status)) await store.release(hash)
      return error(503, failed)
    }
    const accepted = await submitted.json()
    if (typeof accepted.id !== 'string' || !accepted.id) return error(503, failed)

    // The business request has been accepted even if optional confirmation or bookkeeping fails.
    await store.finish(hash, now + duplicateWindow).catch(() => {})
    let confirmation: 'not-requested' | 'accepted' | 'failed' = 'not-requested'
    if (quote.kind === 'service') {
      confirmation = 'failed'
      try {
        const response = await send('customer', { ...customer, to: [quote.email], reply_to: site.email })
        if (response.ok && typeof (await response.json()).id === 'string') confirmation = 'accepted'
      } catch {
        // Surface the separate confirmation outcome without resending the business message.
      }
    }
    return json({ id, confirmation }, 201)
  } catch {
    return error(503, failed)
  }
}
