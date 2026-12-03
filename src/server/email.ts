import { estimatePrice, formatFt, formatQuantity, lineDescription, hasKey } from '../estimate.ts'
import { items, pricing, serviceNames, urgencies } from '../pricing.config.ts'
import { site } from '../site.ts'
import type { Quote } from './quote.ts'

const escape = (value: string) => value.replace(/[&<>"']/g, char =>
  ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' })[char] ?? char)

type Entry = { label: string; value: string; tel?: string }
function message(title: string, entries: Entry[], end = '') {
  return {
    text: [title, ...entries.map(row => `${row.label}: ${row.value}`), end].filter(Boolean).join('\n\n'),
    html: `<!doctype html><html lang="hu"><head><meta charset="utf-8"><meta name="viewport" content="width=device-width, initial-scale=1"></head><body style="margin:0;background:#f5f7fa;color:#243443;font:16px/1.6 Arial,sans-serif"><main style="max-width:560px;margin:0 auto;background:#fff;padding:22px"><h1 style="font-size:24px;line-height:1.25;color:#1d3d59">${escape(title)}</h1>${entries.map(row =>
      `<p style="border-top:1px solid #dce4eb;padding-top:10px;overflow-wrap:anywhere;white-space:pre-wrap"><strong style="color:#1d3d59">${escape(row.label)}</strong><br>${row.tel ? `<a href="tel:${escape(row.tel)}">${escape(row.value)}</a>` : escape(row.value)}</p>`).join('')}${end ? `<p>${escape(end)}</p>` : ''}</main></body></html>`,
  }
}

export function quoteEmails(quote: Quote, id: string, received: Date, privacyVersion: string) {
  const input = quote.estimate
  const result = input && estimatePrice(input)
  const service = serviceNames(input?.services ?? []) || 'Nincs kiválasztva'
  const callback = quote.kind === 'callback'
  const date = new Intl.DateTimeFormat('hu-HU', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Budapest' }).format(received)
  const row = (label: string, value: string): Entry => ({ label, value })
  const contact: Entry[] = [
    row('Név', quote.name),
    { label: 'Telefonszám', value: quote.phone, tel: quote.phone },
    ...(quote.email ? [row('E-mail', quote.email)] : []),
    ...(quote.town ? [row('Település', quote.town)] : []),
    ...(quote.address ? [row('Pontos cím', quote.address)] : []),
  ]
  const details = [
    row('Szolgáltatás', service),
    ...(result?.fees.map(fee => row(fee.label, lineDescription(fee))) ?? []),
    ...(!callback || result?.fees.length ? [
      row('Emelet', input?.floor === null || input?.floor === undefined ? 'Nem alkalmazandó vagy nincs megadva' : String(input.floor)),
      row('Használható lift', input?.lift == null ? 'Nem alkalmazandó vagy nincs megadva' : input.lift ? 'Igen' : 'Nem'),
      row('Kiszállási terület', hasKey(pricing.zones, input?.zone) ? pricing.zones[input.zone].label : input?.zone === 'outside' ? '100 km-en kívül' : 'Nincs megadva'),
      row('Kiegészítők', result?.fees.filter(fee => fee.extra).map(fee => items[fee.id].label).join(', ') || 'Nincs'),
      ...(result?.material ? [row('Munkavégzési segédanyagok kezelése', formatFt(result.material))] : []),
      row('Nettó munkadíj', formatFt(result?.work ?? 0)),
      row('Nettó kiegészítők', formatFt(result?.extras ?? 0)),
      row('Nettó emeleti felár', formatFt(result?.floor ?? 0)),
      row('Nettó kiszállás', formatFt(result?.travel ?? 0)),
      row(callback ? 'Részleges nettó összeg' : 'Nettó összesen', formatFt(result?.net ?? 0)),
      row(`ÁFA (${pricing.vatPercent}%)`, formatFt(result?.vat ?? 0)),
      row(callback ? 'Részleges bruttó összeg' : 'Bruttó becsült végösszeg', formatFt(result?.gross ?? 0)),
    ] : []),
    row('Árkonfiguráció verziója', pricing.version),
  ]
  const title = callback ? 'Új visszahíváskérés' : 'Új szolgáltatási igény'
  const business = {
    subject: callback ? title + (input?.services.length ? ` – ${service}` : '') : `${title} – ${service} – ${quote.town}`,
    ...message(title, [
      row('Kalkuláció azonosítója', id), row('Beérkezés (budapesti idő)', date), ...contact, ...details,
      ...(quote.progress.surface ? [row('Becsült tisztítandó felület, szennyezettség egyeztetendő', `${formatQuantity(quote.progress.surface)} m²`)] : []),
      ...(quote.progress.removal ? [row('Becsült elszállítandó térfogat, állapot egyeztetendő', `${formatQuantity(quote.progress.removal)} m³`)] : []),
      ...(quote.step ? [row('Kalkuláció lépése', String(quote.step))] : []),
      ...(quote.urgency ? [row('Sürgősség', urgencies[quote.urgency])] : []),
      ...(quote.timing ? [row('Kívánt időpont', quote.timing)] : []),
      ...(quote.note ? [row('Megjegyzés', quote.note)] : []),
      row('Forrásoldal', quote.sourcePath), row('Beküldési oldal', quote.landingPath),
      row('Megismert adatkezelési tájékoztató', privacyVersion),
    ]),
  }
  const customer = {
    subject: 'Beérkezett a szolgáltatási igénye – Haláleset Után',
    ...message('Köszönjük megkeresését!', [
      row('Kalkuláció azonosítója', id), ...contact, ...details,
      { label: 'Telefon 0–24 órában', value: site.phone, tel: site.tel.slice(4) },
      row('Weboldal', 'https://halaleset-utan.hu'),
    ], 'Munkatársunk felveszi Önnel a kapcsolatot a részletek, a végleges ár és az időpont egyeztetéséhez.'),
  }
  return { business, customer }
}
