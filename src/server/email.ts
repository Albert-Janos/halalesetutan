import { estimatePrice, estimateSummary, formatFt } from '../estimate.ts'
import { pricing, conditions, urgencies } from '../pricing.config.ts'
import { quoteInterests, services, site } from '../site.ts'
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
  const summary = result ? estimateSummary(result) : 'A pontos ár személyes egyeztetés után adható meg.'
  const date = new Intl.DateTimeFormat('hu-HU', { dateStyle: 'medium', timeStyle: 'short', timeZone: 'Europe/Budapest' }).format(received)
  const details: Entry[] = input && result ? [
    { label: 'Szolgáltatás', value: services.find(service => service.id === input.service)?.title ?? 'Nem meghatározott' },
    { label: 'Érintett terület', value: pricing.areas[input.area].label },
    { label: 'Szennyezettség', value: conditions[input.condition] },
    { label: 'Kiszállási zóna', value: pricing.zones[input.zone].label },
    { label: 'Kiegészítők', value: result.extras.map(extra => extra.label + (extra.included ? ' (az alapcsomag része)' : '')).join(', ') || 'Nincs' },
    { label: 'Becsült munkadíj', value: result.labor === null ? 'Egyedi egyeztetés' : formatFt(result.labor) },
    { label: 'Kiszállási díj', value: result.travel === null ? 'Egyedi egyeztetés' : formatFt(result.travel) },
    { label: 'Árszabály verziója', value: result.version },
  ] : []
  const urgent = quote.urgency === 'urgent' || quote.urgency === 'today'
  const business = {
    subject: `${urgent ? 'SÜRGŐS – Új ajánlatkérés' : 'Új ajánlatkérés – Haláleset Után'} – ${quote.town}`,
    ...message('Új ajánlatkérés', [
      { label: 'Azonosító', value: id },
      { label: 'Beérkezés (budapesti idő)', value: date },
      { label: 'Név', value: quote.name },
      { label: 'Telefonszám', value: quote.phone, tel: quote.phone },
      { label: 'E-mail', value: quote.email || 'Nincs megadva' },
      { label: 'Település', value: quote.town },
      { label: 'Munkavégzési igény', value: quote.urgency ? urgencies[quote.urgency] : 'Nincs megadva' },
      ...details,
      ...(!input && quote.interestService ? [{ label: 'Szolgáltatás', value: quoteInterests.find(service => service.id === quote.interestService)!.title }] : []),
      { label: 'Előzetes becslés', value: summary },
      { label: 'Megjegyzés', value: quote.note || 'Nincs' },
      { label: 'Forrásoldal', value: quote.sourcePath },
      { label: 'Beküldési oldal', value: quote.landingPath },
      { label: 'Beküldési mód', value: input ? 'Árkalkulátor' : 'Önálló űrlap' },
      { label: 'Megismert adatkezelési tájékoztató', value: privacyVersion },
    ]),
  }
  const customer = {
    subject: 'Beérkezett az ajánlatkérése – Haláleset Után',
    ...message('Beérkezett az ajánlatkérése', [
      { label: 'Azonosító', value: id },
      { label: 'Előzetes becslés', value: summary },
      { label: 'Telefon 0–24 órában', value: site.phone, tel: site.tel.slice(4) },
    ], 'A pontos költségről és a munkavégzés lehetőségéről személyes egyeztetés során adunk tájékoztatást.'),
  }
  return { business, customer }
}
