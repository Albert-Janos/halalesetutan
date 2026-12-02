import { measure } from './measurement.ts'
import { quoteInterests } from '../site.ts'
import { pagePath } from '../routes.ts'
import type { EstimateInput } from '../pricing.config.ts'

type Turnstile = {
  render: (container: HTMLElement, options: Record<string, unknown>) => string
  execute: (container: HTMLElement) => void
  remove: (widget: string) => void
}
let loading: Promise<Turnstile> | undefined
function turnstile() {
  if (loading) return loading
  const script = document.createElement('script')
  script.src = 'https://challenges.cloudflare.com/turnstile/v0/api.js?render=explicit'
  loading = new Promise<Turnstile>((resolve, reject) => {
    const fail = () => {
      clearTimeout(timer)
      script.remove()
      loading = undefined
      reject(new Error('Turnstile unavailable'))
    }
    const timer = window.setTimeout(fail, 10000)
    script.onerror = fail
    script.onload = () => {
      const api = (window as Window & { turnstile?: Turnstile }).turnstile
      if (!api) return fail()
      clearTimeout(timer)
      resolve(api)
    }
    document.head.append(script)
  })
  return loading
}

async function challenge(container: HTMLElement, key: string) {
  const api = await turnstile()
  let widget: string | undefined
  let timer: number | undefined
  try {
    return await new Promise<string>((resolve, reject) => {
      const fail = () => reject(new Error('Turnstile verification failed'))
      timer = window.setTimeout(fail, 90000)
      widget = api.render(container, {
        sitekey: key, action: 'quote', execution: 'execute', appearance: 'interaction-only', language: 'hu',
        size: (container.parentElement?.clientWidth ?? 0) >= 330 ? 'flexible' : 'compact',
        callback: resolve, 'error-callback': fail, 'expired-callback': fail, 'timeout-callback': fail,
      })
      api.execute(container)
    })
  } finally {
    clearTimeout(timer)
    if (widget !== undefined) api.remove(widget)
  }
}

export function wireQuoteForm(form: HTMLFormElement, estimate: () => EstimateInput | null = () => null) {
  const button = form.querySelector<HTMLButtonElement>('[type="submit"]')!
  const feedback = form.querySelector<HTMLElement>('.quote-feedback')!
  const status = feedback.querySelector<HTMLElement>('[role="status"]')!
  const key = form.dataset.sitekey
  const interest = form.dataset.quote === 'standalone'
    ? quoteInterests.find(service => service.id === new URLSearchParams(location.search).get('service'))
    : undefined
  const interestLabel = form.querySelector<HTMLElement>('[data-interest]')
  if (interest && interestLabel) {
    interestLabel.textContent = interest.title
    interestLabel.hidden = false
  }
  if (key) button.disabled = false
  let busy = false
  let accepted = false

  const announce = (message: string) => {
    feedback.hidden = false
    status.textContent = message
  }

  form.addEventListener('input', () => measure('quote_start'), { once: true })
  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (!key || busy || accepted || !form.reportValidity()) return
    const values = new FormData(form)
    const landingPath = pagePath(location.pathname.endsWith('/') ? location.pathname : location.pathname + '/') ?? '/'
    const sourcePath = pagePath(new URLSearchParams(location.search).get('from')) ?? landingPath
    const input = {
      sourcePath, landingPath, interestService: interest?.id ?? null,
      name: values.get('name'), phone: values.get('phone'), town: values.get('town'),
      email: values.get('email'), note: values.get('note'), website: values.get('website'),
      privacy: values.has('privacy'), urgency: values.get('urgency') || null, estimate: estimate(),
    }
    busy = true
    button.disabled = true
    button.textContent = 'Küldés folyamatban…'
    try {
      let token: string
      try {
        token = await challenge(form.querySelector<HTMLElement>('[data-turnstile]')!, key)
      } catch {
        announce('A biztonsági ellenőrzés nem sikerült. Próbálja újra, vagy hívjon bennünket.')
        return
      }
      const response = await fetch('/api/quote', {
        method: 'POST', headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ ...input, token }), signal: AbortSignal.timeout(25000),
      })
      const data = await response.json()
      if (response.status !== 201 || typeof data.id !== 'string' || !data.id) {
        announce(typeof data.message === 'string' ? data.message : 'A beérkezést nem tudtuk megerősíteni. Kérjük, hívjon bennünket.')
        return
      }
      accepted = true
      measure('quote_accepted')
      form.reset()
      announce(`Beérkezett az ajánlatkérése. Azonosító: ${data.id}.${data.confirmation === 'failed' ? ' A visszaigazoló e-mailt nem sikerült elküldeni.' : ''}`)
    } catch {
      announce('A beérkezést nem tudtuk megerősíteni. Kérjük, hívjon bennünket.')
    } finally {
      busy = false
      button.disabled = accepted
      button.textContent = accepted ? 'Ajánlatkérés beérkezett' : 'Ajánlatkérés küldése'
    }
  })
}
