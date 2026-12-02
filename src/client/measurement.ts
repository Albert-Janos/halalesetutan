type EventName = 'phone_click' | 'email_click' | 'calculator_start' | 'calculator_service_selected' | 'calculator_completed' | 'service_request_started' | 'service_request_success' | 'callback_request_started' | 'callback_request_success'
type Tag = (...args: unknown[]) => void
const config = {
  ga: import.meta.env.PUBLIC_GA4_ID as string | undefined,
  ads: import.meta.env.PUBLIC_GOOGLE_ADS_ID as string | undefined,
  callback: import.meta.env.PUBLIC_GOOGLE_ADS_CALLBACK_LABEL as string | undefined,
  lead: import.meta.env.PUBLIC_GOOGLE_ADS_QUOTE_LABEL as string | undefined,
}
const ga = /^G-[A-Z0-9]+$/.test(config.ga ?? '') ? config.ga : undefined
const ads = /^AW-[0-9]+$/.test(config.ads ?? '') ? config.ads : undefined
const key = 'halaleset-measurement-v1'
let tag: Tag | undefined
let allowed = false

function consent(value: boolean) {
  const state = value ? 'granted' : 'denied'
  return { analytics_storage: state, ad_storage: state, ad_user_data: state, ad_personalization: 'denied' }
}

export function measure(event: EventName) {
  if (!allowed || !tag) return
  const page = { page_location: location.origin + location.pathname, page_referrer: '' }
  if (ga) tag('event', event, { ...page, send_to: ga })
  const label = event === 'service_request_success' ? config.lead : event === 'callback_request_success' ? config.callback : undefined
  if (ads && label && /^[A-Za-z0-9_-]+$/.test(label)) {
    tag('event', 'conversion', { ...page, send_to: ads + '/' + label })
  }
}

export function wireMeasurement() {
  const id = ga ?? ads
  const controls = document.querySelector<HTMLElement>('[data-measurement]')
  if (!id || !controls) return
  controls.hidden = false
  const status = controls.querySelector('output')!
  const apply = (value: boolean) => {
    allowed = value
    status.textContent = value ? 'Mérés engedélyezve.' : 'Mérés kikapcsolva.'
    if (!tag && value) {
      const host = window as Window & { dataLayer?: unknown[] }
      host.dataLayer ??= []
      tag = function () { host.dataLayer!.push(arguments) }
      tag('consent', 'default', consent(false))
      tag('set', { page_location: location.origin + location.pathname, page_referrer: '' })
      tag('js', new Date())
      tag('consent', 'update', consent(true))
      if (ga) tag('config', ga, { send_page_view: false, allow_google_signals: false })
      if (ads) tag('config', ads, { send_page_view: false, allow_ad_personalization_signals: false })
      const script = document.createElement('script')
      script.async = true
      script.src = 'https://www.googletagmanager.com/gtag/js?id=' + encodeURIComponent(id)
      document.head.append(script)
      return
    }
    tag?.('consent', 'update', consent(value))
  }
  try { apply(localStorage.getItem(key) === 'yes') } catch { apply(false) }
  controls.querySelectorAll<HTMLButtonElement>('button[data-allow]').forEach(button => {
    button.addEventListener('click', () => {
      const value = button.dataset.allow === 'yes'
      try { localStorage.setItem(key, value ? 'yes' : 'no') } catch { /* use the choice for the current page */ }
      apply(value)
    })
  })
  document.addEventListener('click', event => {
    const link = (event.target as Element | null)?.closest?.('a')
    if (link?.href.startsWith('tel:')) measure('phone_click')
    if (link?.href.startsWith('mailto:')) measure('email_click')
  })
}
