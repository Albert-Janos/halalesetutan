import { test } from 'node:test'
import assert from 'node:assert/strict'
import { DatabaseSync } from 'node:sqlite'
import { readFileSync } from 'node:fs'
import { estimatePrice, formatFt, parseEstimate, quantity, remainingQuantity, splitRemoval, splitSurface } from '../src/estimate.ts'
import { combinedFlow, flows, items, pricing, resolveServices } from '../src/pricing.config.ts'
import type { EstimateInput, Service } from '../src/pricing.config.ts'
import { estimateEndpoint, quoteEndpoint } from '../src/server/api.ts'
import { normalizePhone } from '../src/server/quote.ts'
import { d1Store } from '../src/server/store.ts'
import { onRequest as pagesEstimate } from '../functions/api/estimate.ts'
import { onRequest as pagesQuote } from '../functions/api/quote.ts'

const simple: EstimateInput = { services: ['hagyatek'], amounts: { normal: 5 }, zone: 'budapest', floor: 0, lift: null }
const combined: EstimateInput = {
  services: ['halaleset'], amounts: { surface: 5, fluidSurface: 2, contaminated: 3, fluids: 1, ozone: 60, ulv: 60 },
  zone: 'pest', floor: 0, lift: null,
}
const cases = [
  ['normál kiürítés', simple, 50000, 63500],
  ['kiürítés lift nélkül', { ...simple, zone: 'pest', floor: 2, lift: false }, 125000, 158750],
  ['kiürítés lifttel', { ...simple, zone: 'pest', floor: 2, lift: true }, 75000, 95250],
  ['testnedves felület', { ...simple, services: ['halaleset'], amounts: { fluidSurface: 2 }, floor: 3, lift: false }, 20000, 25400],
  ['három köbméter szennyezett textília', { ...simple, services: ['kiurites'], amounts: { fluids: 3 } }, 60000, 76200],
  ['kombinált becslés', combined, 181000, 229870],
  ['teljes kombináció emeleti felárral', { ...combined, services: ['halaleset', 'kiurites'], amounts: { ...combined.amounts, fluids: 3 }, floor: 2, lift: false }, 271000, 344170],
  ['extrém takarítás, regionális kiszállás', { ...simple, services: ['extrem'], amounts: { contaminated: 1.5, surface: .5 }, zone: 'regional' }, 63000, 80010],
] as const
for (const [name, raw, net, gross] of cases) {
  test(name, () => {
    const input = parseEstimate(raw)
    assert.ok(input)
    const result = estimatePrice(input)
    assert.equal(result.net, net)
    assert.equal(result.gross, gross)
    assert.equal(result.vat, gross - net)
    assert.equal(result.net, result.work + result.extras + result.floor + result.travel)
  })
}
for (const [item, limits] of [['ozone', [30, 30.5, 60, 60.5]], ['ulv', [50, 50.5, 100, 100.5]]] as const) {
  test(item + ' megkezdett területegységek', () => {
    for (const [index, amount] of limits.entries()) {
      const input = parseEstimate({ ...simple, services: ['fertotlenites'], amounts: { [item]: amount } })
      assert.ok(input)
      assert.equal(estimatePrice(input).net, [10000, 20000, 20000, 30000][index])
    }
  })
}
test('mind az öt önálló szolgáltatás kizárólag engedélyezett tételeket fogad', () => {
  for (const service of Object.keys(flows) as Service[]) {
    const allowed = [...flows[service].work, ...flows[service].extras]
    const input = parseEstimate({ ...simple, services: [service], amounts: Object.fromEntries(allowed.map(id => [id, 1])) })
    assert.ok(input)
    assert.equal(estimatePrice(input).fees.length, allowed.length)
    const forbidden = Object.keys(items).find(id => !allowed.some(item => item === id))
    if (forbidden) assert.equal(parseEstimate({ ...input, amounts: { ...input.amounts, [forbidden]: 1 } }), null)
  }
  assert.equal(quantity('0,5'), .5)
  assert.equal(quantity('1,5', true), null)
  for (const invalid of [-1, Infinity, NaN, '0,5,1', '1e3', '3.123', '10001']) assert.equal(quantity(invalid), null)
  for (const update of [{ amounts: {} }, { amounts: { normal: -1 } }, { zone: 'outside' }, { floor: .5 }, { lift: 'false' }, { floor: 2, lift: null }]) {
    assert.equal(parseEstimate({ ...simple, ...update }), null)
  }
  assert.ok(parseEstimate({ services: [], amounts: {}, zone: null, floor: null, lift: null }, true))
})
const origin = 'https://preview.example'
const request = (path: string, value: unknown, headers: HeadersInit = {}) => new Request(origin + path, {
  method: 'POST', headers: { Origin: origin, 'Content-Type': 'application/json', ...headers }, body: JSON.stringify(value),
})
const quote = { kind: 'service', sourcePath: '/arak/', landingPath: '/arak/', step: 6, address: '', timing: '', priceVersion: pricing.version, approvedGross: 63500, name: 'Árvíz <teszt>', phone: '06 (70) 803-5094', town: 'Budapest', email: 'customer@example.com', note: '<img src=x onerror=alert(1)>\nMegjegyzés', privacy: true, website: '', token: 'test-token', estimate: simple, urgency: null }
const callback = { ...quote, kind: 'callback', estimate: null, step: 1, email: '' }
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
  assert.equal((await estimateEndpoint(request('/api/estimate', { ...simple, zone: 'invalid' }))).status, 400)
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
  assert.equal(business.payload.subject, 'Új szolgáltatási igény – Normál lakás- és hagyatékkiürítés – Budapest')
  assert.equal(business.headers.get('idempotency-key'), id + '/business')
  assert.equal(customer.headers.get('idempotency-key'), id + '/customer')
  for (const message of [business, customer]) {
    assert.match(message.payload.html, /width=device-width/)
    assert.ok(message.payload.text.includes(formatFt(estimatePrice(simple).gross)))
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
  const response = await f.submit(callback)
  assert.equal(response.status, 201)
  assert.equal((await response.json()).confirmation, 'not-requested')
  assert.equal(f.mail.length, 1)
  assert.equal(f.mail[0].payload.reply_to, undefined)
  assert.equal(f.mail[0].payload.subject, 'Új visszahíváskérés')
  assert.match(f.mail[0].payload.text, /Kalkuláció lépése: 1/)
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
  const results = await Promise.all([f.submit(callback), f.submit(callback)])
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
  const response = await f.submit({ ...callback, interestService: 'hagyatek', sourcePath: '/hagyatekkiurites/', landingPath: '/kapcsolat/' })
  assert.equal(response.status, 201)
  assert.match(f.mail[0].payload.text, /Forrásoldal: \/hagyatekkiurites\//)
  assert.match(f.mail[0].payload.text, /Beküldési oldal: \/kapcsolat\//)
  assert.match(f.mail[0].payload.text, /Szolgáltatás: Normál lakás- és hagyatékkiürítés/)
  assert.equal((await f.submit({ ...callback, interestService: 'hagyatek', sourcePath: '/arak/', landingPath: '/kapcsolat/' })).status, 409)
})

test('extrém takarítás részleges visszahívási kontextussal', async t => {
  const f = fixture()
  t.after(() => f.db.close())
  assert.ok(parseEstimate({ ...simple, services: ['extrem'] }))
  const response = await f.submit({ ...callback, estimate: { services: ['extrem'], amounts: { surface: '1,5' }, zone: null, floor: null, lift: null }, sourcePath: '/extrem-takaritas/', landingPath: '/kapcsolat/' })
  assert.equal(response.status, 201)
  assert.match(f.mail[0].payload.text, /Szolgáltatás: Extrém takarítás/)
  assert.match(f.mail[0].payload.text, /1,5 m²/)
  assert.match(f.mail[0].payload.text, /Forrásoldal: \/extrem-takaritas\//)
})

test('régi árverzió vagy eltérő jóváhagyott összeg új jóváhagyást igényel', async t => {
  const f = fixture()
  t.after(() => f.db.close())
  for (const update of [{ priceVersion: 'old' }, { approvedGross: 1 }]) {
    const response = await f.submit({ ...quote, ...update })
    assert.equal(response.status, 409)
    assert.deepEqual((await response.json()).estimate, estimatePrice(simple))
  }
  assert.equal(f.verifications, 0)
  assert.equal(f.mail.length, 0)
  assert.equal((await f.submit()).status, 201)
})

test('az egyesített kérdéssor a közös munkákat egyetlen elsődleges tételként tartalmazza', () => {
  const flow = combinedFlow(['halaleset', 'extrem', 'fertotlenites', 'kiurites', 'hagyatek'])
  assert.deepEqual(new Set(flow.work), new Set(['normal', 'contaminated', 'fluids', 'surface', 'fluidSurface']))
  assert.equal(flow.work.length, 5)
  assert.deepEqual(flow.extras, ['ozone', 'ulv'])
  assert.deepEqual(resolveServices('teljes-koru'), ['halaleset', 'kiurites'])
  const { services, ...legacy } = simple
  assert.deepEqual(parseEstimate({ ...legacy, service: services[0] }), parseEstimate(simple))
  for (const invalid of [[], ['hagyatek', 'hagyatek'], ['hagyatek', 'ismeretlen'], 'hagyatek', ['teljes-koru']]) {
    assert.equal(parseEstimate({ ...simple, services: invalid }), null)
  }
  assert.equal(parseEstimate({ ...simple, services: ['hagyatek', 'fertotlenites'], amounts: { normal: 5, fluids: 2 } }), null)
})

test('az API egy összevont összeget számol és mindkét e-mail felsorolja a szolgáltatásokat', async t => {
  const f = fixture()
  t.after(() => f.db.close())
  const estimate = {
    services: ['fertotlenites', 'kiurites', 'halaleset'],
    amounts: { normal: 5, surface: 2, ozone: 31, ulv: 51 },
    zone: 'pest', floor: 2, lift: false,
  }
  const estimateResponse = await pagesEstimate({ request: request('/api/estimate', estimate) })
  assert.equal(estimateResponse.status, 200)
  const result = await estimateResponse.json()
  assert.deepEqual(result.fees.map((fee: { id: string }) => fee.id), ['normal', 'surface', 'ozone', 'ulv'])
  assert.equal(result.work, 60000)
  assert.equal(result.extras, 40000)
  assert.equal(result.travel, 25000)
  assert.equal(result.floor, 50000)
  assert.equal(result.net, 175000)
  assert.equal(result.gross, 222250)
  const submission = { ...quote, estimate, approvedGross: result.gross }
  assert.equal((await f.submit(submission)).status, 201)
  assert.equal(f.mail.length, 2)
  for (const message of f.mail) {
    for (const name of ['Haláleset utáni takarítás', 'Haláleset utáni kiürítés', 'Fertőtlenítés és szagtalanítás']) {
      assert.ok(message.payload.text.includes(name))
    }
    assert.ok(message.payload.text.includes(formatFt(result.gross)))
  }
  const { normal, ...otherAmounts } = estimate.amounts
  assert.equal((await f.submit({
    ...submission,
    estimate: { ...estimate, services: [...estimate.services].reverse(), amounts: { ...otherAmounts, normal } },
  })).status, 409)
  assert.equal(f.mail.length, 2)
})

test('a felület vegyes szennyezettsége a teljes mennyiséget osztja fel', () => {
  assert.deepEqual(splitSurface(10, 2), { surface: 8, fluidSurface: 2 })
  assert.deepEqual(splitSurface(.3, .1), { surface: .2, fluidSurface: .1 })
  assert.equal(splitSurface(5, 6), null)
})

test('a vegyes ingóságok részösszege pontosan egyezik a megadott teljes térfogattal', () => {
  assert.deepEqual(splitRemoval(10, 6, 3, 1), { normal: 6, contaminated: 3, fluids: 1 })
  assert.equal(remainingQuantity(.3, [.1, .2]), 0)
  assert.equal(splitRemoval(10, 6, 3, 2), null)
  assert.equal(splitRemoval(10, 6, 3, 0), null)
})

test('a visszahívás a még nem besorolt mennyiségeket ár és kötelező besorolás nélkül továbbítja', async t => {
  const f = fixture()
  t.after(() => f.db.close())
  const response = await f.submit({
    ...callback, step: 2,
    estimate: { services: ['halaleset', 'kiurites'], amounts: {}, zone: null, floor: null, lift: null },
    progress: { surface: 7.5, removal: 2 },
  })
  assert.equal(response.status, 201)
  assert.equal(f.mail.length, 1)
  assert.match(f.mail[0].payload.text, /szennyezettség egyeztetendő: 7,5 m²/)
  assert.match(f.mail[0].payload.text, /állapot egyeztetendő: 2 m³/)
  assert.doesNotMatch(f.mail[0].payload.text, /bruttó összeg/)
})
