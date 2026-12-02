import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { estimatePrice, estimateSummary, parseEstimate } from '../src/estimate.ts'
import { pricing, conditions, urgencies } from '../src/pricing.config.ts'
import type { EstimateInput, Extra } from '../src/pricing.config.ts'
import { estimateEndpoint, quoteEndpoint } from '../src/server/api.ts'
import { d1Store } from '../src/server/store.ts'
import { normalizePhone } from '../src/server/quote.ts'
import { onRequest as pagesEstimate } from '../functions/api/estimate.ts'
import { onRequest as pagesQuote } from '../functions/api/quote.ts'

const simple: EstimateInput = { service: 'halaleset', area: 'up40', zone: 'up30', condition: 'known', urgency: 'today', extras: ['szagtalanitas'] }

test('versioned prices, exact lower bound, upper rounding and zero surcharges', () => {
  const result = estimatePrice(simple)
  assert.equal(result.labor, 116870)
  assert.equal(result.travel, 9900)
  assert.equal(result.minimum, 156670)
  assert.equal(result.maximum, 196000)
  assert.equal(result.version, pricing.version)
  assert.deepEqual(result.surcharges, { night: 0, weekend: 0, holiday: 0 })
  const starting = estimatePrice({ ...simple, area: 'up20', zone: 'budapest', extras: [] })
  assert.equal(starting.minimum, pricing.services.halaleset.from)
})

test('all supported pricing combinations use a valid range or an individual offer', () => {
  const extras = Object.keys(pricing.extras) as Extra[]
  let combinations = 0
  for (const service of ['unknown', ...Object.keys(pricing.services)])
    for (const area of Object.keys(pricing.areas))
      for (const zone of Object.keys(pricing.zones))
        for (const condition of Object.keys(conditions))
          for (const urgency of Object.keys(urgencies))
            for (let mask = 0; mask < 2 ** extras.length; mask++) {
              const input = parseEstimate({ service, area, zone, condition, urgency, extras: extras.filter((_, n) => mask & (1 << n)) })
              assert.ok(input)
              const result = estimatePrice(input)
              const numeric = ['halaleset', 'fertotlenites'].includes(service) &&
                !['over100', 'unknown'].includes(area) && zone !== 'unknown' && condition === 'known' && mask < 2
              assert.equal(result.minimum !== null, numeric)
              assert.equal(result.maximum !== null, numeric)
              assert.doesNotMatch(estimateSummary(result), /NaN|Infinity/)
              if (numeric) {
                assert.ok(result.minimum! >= result.starting!)
                assert.equal(result.maximum, Math.ceil(result.minimum! * 1.25 / 1000) * 1000)
              }
              combinations++
            }
  assert.equal(combinations, 20160)
})

test('included and repeated extras do not create an extra charge', () => {
  const input = parseEstimate({ ...simple, extras: ['szagtalanitas', 'szagtalanitas'] })
  assert.ok(input)
  assert.deepEqual(estimatePrice(input), estimatePrice(simple))
  for (const [service, extra] of [['szagtalanitas', 'szagtalanitas'], ['hagyatek', 'butor'], ['teljes-koru', 'hagyatek']]) {
    const selection = parseEstimate({ ...simple, service, extras: [extra] })
    assert.ok(selection)
    assert.equal(estimatePrice(selection).extras[0].included, true)
    assert.equal(estimatePrice(selection).minimum, null)
  }
  assert.equal(parseEstimate({ ...simple, service: ['halaleset', 'fertotlenites'] }), null)
  assert.equal(parseEstimate({ ...simple, zone: '__proto__' }), null)
  assert.equal(parseEstimate({ ...simple, urgency: 'weekend' }), null)
})

const origin = 'https://preview.example'
const request = (path: string, value: unknown, headers: HeadersInit = {}) => new Request(origin + path, {
  method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(value),
})
const quote = { name: 'Árvíz <teszt>', phone: '06 (70) 803-5094', town: 'Budapest', email: 'customer@example.com', note: '<img src=x onerror=alert(1)>\nMegjegyzés', privacy: true, website: '', token: 'test-token', estimate: simple, urgency: null }
const env = { RESEND_API_KEY: 'test-key', QUOTE_FROM_EMAIL: 'quote@sender.example', TURNSTILE_SECRET_KEY: 'test-secret', TURNSTILE_HOSTNAME: 'preview.example', QUOTE_HMAC_SECRET: 'test-only-hmac-key-material-32-bytes', QUOTE_PRIVACY_VERSION: 'test-v1' }
const time = new Date('2026-12-02T12:00:00Z')

function fixture(opts: { verification?: object; business?: number; confirmation?: number; networkError?: boolean } = {}) {
  const db = new DatabaseSync(':memory:')
  db.exec(readFileSync(new URL('../migrations/0001_quote_gate.sql', import.meta.url), 'utf8'))
  const store = d1Store({ prepare(sql) {
    return { bind(...values) {
      const statement = db.prepare(sql)
      return { first: async <T>() => (statement.get(...values) ?? null) as T | null, run: async () => statement.run(...values) }
    } }
  } })
  const mail: { headers: Headers; payload: Record<string, any> }[] = []
  let verifications = 0
  const transport: typeof fetch = async (target, init) => {
    if (String(target).startsWith('https://challenges.cloudflare.com/')) {
      verifications++
      assert.equal(String(init?.body).includes('response=test-token'), true)
      return Response.json(opts.verification ?? { success: true, hostname: 'preview.example', action: 'quote' })
    }
    assert.equal(target, 'https://api.resend.com/emails')
    mail.push({ headers: new Headers(init?.headers), payload: JSON.parse(String(init?.body)) })
    if (opts.networkError) throw new Error('Ambiguous delivery')
    const status = (mail.at(-1)?.headers.get('idempotency-key')?.endsWith('/customer') ? opts.confirmation : opts.business) ?? 200
    return Response.json(status === 200 ? { id: 'provider-accepted' } : { message: 'provider error' }, { status })
  }
  const submit = (body: object = quote, settings = env) => quoteEndpoint(request('/api/quote', body), settings, store, '192.0.2.1', transport, time)
  return { db, mail, submit, get verifications() { return verifications } }
}

test('server endpoint matches client estimate and ignores supplied totals', async () => {
  const response = await pagesEstimate({ request: request('/api/estimate', { ...simple, minimum: 1, total: 0 }) })
  assert.equal(response.status, 200)
  assert.deepEqual(await response.json(), estimatePrice(simple))
  assert.equal(response.headers.get('cache-control'), 'no-store')
  assert.equal((await estimateEndpoint(request('/api/estimate', { ...simple, area: 'invalid' }))).status, 400)
  assert.equal((await estimateEndpoint(request('/api/estimate', simple, { Origin: 'https://other.example' }))).status, 403)
  assert.equal((await estimateEndpoint(new Request(origin + '/api/estimate'))).status, 405)
  assert.equal((await estimateEndpoint(request('/api/estimate', { large: 'á'.repeat(2500) }))).status, 413)
  assert.equal((await estimateEndpoint(request('/api/estimate', simple, { 'Content-Type': 'text/plain' }))).status, 415)
})

test('linked submission recalculates and sends both escaped multipart templates', async t => {
  const f = fixture()
  t.after(() => f.db.close())
  const response = await f.submit({ ...quote, estimate: { ...simple, total: 1, version: 'forged' } })
  assert.equal(response.status, 201)
  const { id, confirmation } = await response.json()
  assert.equal(confirmation, 'accepted')
  assert.equal(f.mail.length, 2)
  const [business, customer] = f.mail
  assert.deepEqual(business.payload.to, ['halalesetutansegitunk@gmail.com'])
  assert.deepEqual(customer.payload.to, ['customer@example.com'])
  assert.equal(business.payload.reply_to, quote.email)
  assert.equal(business.payload.from, env.QUOTE_FROM_EMAIL)
  assert.equal(business.payload.subject, 'SÜRGŐS – Új ajánlatkérés – Budapest')
  assert.equal(business.headers.get('idempotency-key'), id + '/business')
  assert.equal(customer.headers.get('idempotency-key'), id + '/customer')
  for (const message of [business, customer]) {
    assert.match(message.payload.html, /width=device-width/)
    assert.ok(message.payload.text.includes(estimateSummary(estimatePrice(simple))))
  }
  assert.match(business.payload.html, /tel:\+36708035094/)
  assert.match(business.payload.html, /&lt;img/)
  assert.doesNotMatch(business.payload.html, /<img/)
  assert.match(business.payload.text, /13:00/)
  assert.ok(business.payload.text.includes(pricing.version))
  assert.doesNotMatch(customer.payload.text, /onerror|Megjegyzés/)
  assert.equal((await f.submit()).status, 409)
  assert.equal(f.mail.length, 2)
})

test('standalone request without email only sends the business message', async t => {
  const f = fixture()
  t.after(() => f.db.close())
  const response = await f.submit({ ...quote, estimate: null, urgency: null, email: '' })
  assert.equal(response.status, 201)
  assert.equal((await response.json()).confirmation, 'not-requested')
  assert.equal(f.mail.length, 1)
  assert.equal(f.mail[0].payload.reply_to, undefined)
  assert.equal(f.mail[0].payload.subject, 'Új ajánlatkérés – Haláleset Után – Budapest')
  assert.match(f.mail[0].payload.text, /Önálló űrlap/)
})

test('malformed, honeypot, injection, consent, phone and missing config fail closed', async t => {
  const f = fixture()
  t.after(() => f.db.close())
  for (const update of [{ website: 'bot' }, { privacy: false }, { name: '' }, { phone: '00000' }, { town: 'Budapest\r\nBcc: spam' }, { email: 'a@example.com\nb@example.com' }, { estimate: { invalid: true } }]) {
    assert.equal((await f.submit({ ...quote, ...update })).status, 400)
  }
  assert.equal((await f.submit(quote, { ...env, RESEND_API_KEY: '' })).status, 503)
  assert.equal((await f.submit(quote, { ...env, QUOTE_FROM_EMAIL: 'test@gmail.com' })).status, 503)
  const missingDb = await pagesQuote({ request: request('/api/quote', quote, { 'CF-Connecting-IP': '192.0.2.1' }), env })
  assert.equal(missingDb.status, 503)
  assert.equal(f.verifications, 0)
  assert.equal(f.mail.length, 0)
  for (const input of ['06 70 803 5094', '0036708035094', '+36 (70) 803-5094', '708035094', '36708035094']) {
    assert.equal(normalizePhone(input), '+36708035094')
  }
  assert.equal(normalizePhone('+36 1 555 5555'), '+3615555555')
  assert.equal(normalizePhone('36 123 456'), '+3636123456')
  assert.equal(normalizePhone('+44 20 7946 0958'), '+442079460958')
  assert.equal(normalizePhone('0700google'), null)
})

test('Turnstile enforces action and host, rate limit fires before the sixth verification', async t => {
  for (const verification of [
    { success: false }, { success: true, hostname: 'other.example', action: 'quote' },
    { success: true, hostname: 'preview.example', action: 'different' },
  ]) {
    const f = fixture({ verification })
    t.after(() => f.db.close())
    for (let attempt = 0; attempt < 5; attempt++) assert.equal((await f.submit()).status, 422)
    assert.equal((await f.submit()).status, 429)
    assert.equal(f.verifications, 5)
    assert.equal(f.mail.length, 0)
  }
})

test('a concurrent duplicate is reserved atomically and sends once', async t => {
  const f = fixture()
  t.after(() => f.db.close())
  const results = await Promise.all([f.submit({ ...quote, email: '' }), f.submit({ ...quote, email: '' })])
  assert.deepEqual(results.map(r => r.status).sort(), [201, 409])
  assert.equal(f.mail.length, 1)
})

test('rejected or ambiguous business delivery never succeeds, confirmation failure is separate', async t => {
  for (const [settings, repeatStatus] of [[{ business: 422 }, 503], [{ networkError: true }, 409]] as const) {
    const f = fixture(settings)
    t.after(() => f.db.close())
    const response = await f.submit()
    assert.equal(response.status, 503)
    assert.equal((await response.json()).id, undefined)
    assert.equal(f.mail.length, 1)
    assert.equal((await f.submit()).status, repeatStatus)
  }
  const f = fixture({ confirmation: 503 })
  t.after(() => f.db.close())
  const response = await f.submit()
  assert.equal(response.status, 201)
  assert.equal((await response.json()).confirmation, 'failed')
  assert.equal((await f.submit()).status, 409)
  assert.equal(f.mail.length, 2)
})

test('commercial source and submission path are distinct and allowlisted', async t => {
  const f = fixture()
  t.after(() => f.db.close())
  assert.equal((await f.submit({ ...quote, sourcePath: 'https://other.example/?phone=123' })).status, 400)
  const response = await f.submit({ ...quote, estimate: null, interestService: 'hagyatek', sourcePath: '/hagyatekkiurites/', landingPath: '/kapcsolat/' })
  assert.equal(response.status, 201)
  assert.match(f.mail[0].payload.text, /Forrásoldal: \/hagyatekkiurites\//)
  assert.match(f.mail[0].payload.text, /Beküldési oldal: \/kapcsolat\//)
  assert.match(f.mail[0].payload.text, /Szolgáltatás: Hagyatékkiürítés/)
  assert.equal((await f.submit({ ...quote, estimate: null, interestService: 'hagyatek', sourcePath: '/arak/', landingPath: '/kapcsolat/' })).status, 409)
})

test('extreme cleaning has quote attribution without a numeric calculator option', async t => {
  const f = fixture()
  t.after(() => f.db.close())
  assert.equal(parseEstimate({ ...simple, service: 'extrem' }), null)
  const response = await f.submit({ ...quote, estimate: null, interestService: 'extrem', sourcePath: '/extrem-takaritas/', landingPath: '/kapcsolat/' })
  assert.equal(response.status, 201)
  assert.match(f.mail[0].payload.text, /Szolgáltatás: Extrém takarítás/)
  assert.match(f.mail[0].payload.text, /Forrásoldal: \/extrem-takaritas\//)
})
