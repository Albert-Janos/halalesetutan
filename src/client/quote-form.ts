import { measure } from './measurement.ts'
import { resolveServices, serviceNames } from '../pricing.config.ts'
import type { Estimate } from '../estimate.ts'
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

type Context = {
  estimate?: EstimateInput
  approved?: Estimate
  step?: number
  progress?: { surface: number | null; removal: number | null }
}

export function wireQuoteForm(form: HTMLFormElement, context: () => Context = () => ({}), refresh?: (estimate: Estimate, message: string) => void) {
  const button = form.querySelector<HTMLButtonElement>('[type="submit"]')!
  const feedback = form.querySelector<HTMLElement>('.quote-feedback')!
  const status = feedback.querySelector<HTMLElement>('[role="status"]')!
  const key = form.dataset.sitekey
  const service = form.dataset.kind === 'service'
  const interest = new URLSearchParams(location.search).get('service')
  const interestedServices = resolveServices(interest)
  const interestLabel = form.querySelector<HTMLElement>('[data-interest]')
  if (interestedServices.length && interestLabel) {
    interestLabel.textContent = serviceNames(interestedServices)
    interestLabel.hidden = false
  }
  if (key) button.disabled = false
  let busy = false
  let accepted = false
  const label = button.textContent
  const announce = (message: string) => {
    feedback.hidden = false
    status.textContent = message
  }
  const started = () => measure(service ? 'service_request_started' : 'callback_request_started')
  if (form.hasAttribute('data-standalone')) form.addEventListener('input', started, { once: true })

  form.addEventListener('submit', async event => {
    event.preventDefault()
    if (!key || busy || accepted || !form.reportValidity()) return
    const values = new FormData(form)
    const landingPath = pagePath(location.pathname.endsWith('/') ? location.pathname : location.pathname + '/') ?? '/'
    const sourcePath = pagePath(new URLSearchParams(location.search).get('from')) ?? landingPath
    const { estimate, approved, step, progress } = context()
    if (service && (!estimate || !approved)) return
    const input = {
      kind: service ? 'service' : 'callback',
      sourcePath, landingPath, interestService: estimate || !interestedServices.length ? null : interest, step: step ?? null, progress,
      name: values.get('name'), phone: values.get('phone'), town: values.get('town'),
      email: values.get('email'), address: values.get('address'), timing: values.get('timing'),
      note: values.get('note'), website: values.get('website'), privacy: values.has('privacy'),
      urgency: values.get('urgency') || null, estimate: estimate ?? null,
      priceVersion: approved?.version, approvedGross: approved?.gross,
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
      if (response.status === 409 && data.estimate && refresh) {
        refresh(data.estimate, data.message)
        return
      }
      if (response.status !== 201 || typeof data.id !== 'string' || !data.id) {
        announce(typeof data.message === 'string' ? data.message : 'A beérkezést nem tudtuk megerősíteni. Kérjük, hívjon bennünket.')
        return
      }
      accepted = true
      measure(service ? 'service_request_success' : 'callback_request_success')
      form.reset()
      const success = service
        ? 'Köszönjük megkeresését! Szolgáltatási igényét megkaptuk. Munkatársunk hamarosan felveszi Önnel a kapcsolatot a részletek egyeztetéséhez.'
        : 'Köszönjük! Visszahívási igényét megkaptuk. Munkatársunk jelentkezik a megadott telefonszámon.'
      announce(success + (data.confirmation === 'failed' ? ' A visszaigazoló e-mailt nem sikerült elküldeni.' : ''))
    } catch {
      announce('A beérkezést nem tudtuk megerősíteni. Kérjük, hívjon bennünket.')
    } finally {
      busy = false
      button.disabled = accepted
      button.textContent = accepted ? 'Az igény beérkezett' : label
    }
  })
}
