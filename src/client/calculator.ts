import { estimatePrice, formatFt, lineDescription, needsRemoval, parseEstimate, quantity } from '../estimate.ts'
import type { Estimate } from '../estimate.ts'
import { combinedFlow, parseServices, removal, resolveServices, serviceNames, surfaces, treatments } from '../pricing.config.ts'
import type { EstimateInput, Service } from '../pricing.config.ts'
import { measure } from './measurement.ts'
import { wireQuoteForm } from './quote-form.ts'
import { workQuantity } from './work-quantity.ts'

export function wireCalculator(root: HTMLElement) {
  const find = <T extends HTMLElement = HTMLElement>(key: string) => root.querySelector<T>(key)!
  const stages = [...root.querySelectorAll<HTMLElement>('[data-stage]')]
  const controls = [...root.querySelectorAll<HTMLInputElement>('[name="price-service"]')]
  const next = find<HTMLButtonElement>('[data-next]')
  const back = find<HTMLButtonElement>('[data-back]')
  const floor = find<HTMLInputElement>('[data-floor]')
  const lift = find<HTMLSelectElement>('[data-lift]')
  const dialog = find<HTMLDialogElement>('dialog')
  const surface = workQuantity(find('[data-group="surface"]'), true)
  const furniture = workQuantity(find('[data-group="removal"]'), false)
  const treatmentControls = treatments.map(id => {
    const card = find(`[data-treatment="${id}"]`)
    return { id, card, enabled: card.querySelector<HTMLInputElement>('[data-enable-treatment]')!,
      area: card.querySelector<HTMLElement>('[data-treatment-area]')!,
      quantity: card.querySelector<HTMLInputElement>('[data-treatment-quantity]')! }
  })
  let selected = resolveServices(root.dataset.prefill ? new URLSearchParams(location.search).get('service') : null)
  let stage: 1 | 2 | 3 | 4 | 'request' = 1
  let started = false
  let result: Estimate | undefined
  let approved: Estimate | undefined
  let calculation: EstimateInput | undefined

  const announce = (message: string) => {
    const feedback = find('[data-calc-message]')
    feedback.hidden = !message
    feedback.textContent = message
  }
  const zone = () => root.querySelector<HTMLInputElement>('[name="zone"]:checked')?.value ?? null

  function context(partial: boolean): EstimateInput | null {
    const surfaceAmounts = surface.amounts()
    const removalAmounts = furniture.amounts()
    if (!partial && (!surfaceAmounts || !removalAmounts)) return null
    const amounts = { ...surfaceAmounts, ...removalAmounts }
    for (const treatment of treatmentControls) {
      if (treatment.card.hidden || !treatment.enabled.checked) continue
      const amount = quantity(treatment.quantity.value)
      if (!amount && !partial) return null
      if (amount) amounts[treatment.id] = amount
    }
    const raw = {
      services: selected, amounts, zone: zone(), floor: floor.value === '' ? null : quantity(floor.value, true, 100),
      lift: lift.value === '' ? null : lift.value === 'yes',
    }
    return parseEstimate(raw, partial)
  }

  function show(step: typeof stage, focus = true) {
    stage = step
    announce('')
    stages.forEach(section => { section.hidden = section.dataset.stage !== String(step) })
    find('[data-step-label]').hidden = step === 'request'
    find('[data-step-label]').textContent = step === 'request' ? '' : `${step}. lépés / 4`
    next.hidden = step === 4 || step === 'request'
    next.disabled = step === 1 && !selected.length
    next.textContent = step === 3 ? 'Becsült ár megtekintése' : 'Tovább'
    back.hidden = step === 1 || step === 'request'
    if (step === 3) {
      find('[data-access]').hidden = !needsRemoval(furniture.amounts() ?? {})
      find('[data-lift-label]').hidden = !(Number(floor.value) > 0)
    }
    if (focus) stages.find(section => !section.hidden)?.querySelector('h3')?.focus()
  }

  function select(services: Service[]) {
    selected = services
    for (const control of controls) control.checked = selected.some(id => id === control.value)
    const flow = combinedFlow(selected)
    const allowed = [...flow.work, ...flow.extras]
    surface.configure(surfaces.filter(id => allowed.includes(id)), selected.includes('halaleset'), false)
    furniture.configure(removal.filter(id => allowed.includes(id)), selected.includes('kiurites') || selected.includes('hagyatek'),
      selected.includes('hagyatek') && !selected.includes('kiurites') && !selected.includes('extrem'))
    for (const treatment of treatmentControls) {
      treatment.card.hidden = !allowed.includes(treatment.id)
      if (treatment.card.hidden) treatment.enabled.checked = false
      treatment.area.hidden = !treatment.enabled.checked
    }
    find('[data-treatments]').hidden = treatmentControls.every(treatment => treatment.card.hidden)
    find('[data-treatment-title]').textContent = selected.length === 1 && selected[0] === 'fertotlenites'
      ? 'Szagtalanítás és fertőtlenítés' : 'Kiegészítő kezelések'
  }

  function trackSelection() {
    if (!selected.length) return
    if (!started) measure('calculator_start')
    started = true
    measure('calculator_service_selected')
  }

  function render(estimate: Estimate) {
    const rows = (selector: string, values: [string, string][]) => {
      find(selector).replaceChildren(...values.map(([label, amount]) => {
        const row = document.createElement('div')
        const term = document.createElement('dt')
        const description = document.createElement('dd')
        term.textContent = label
        description.textContent = amount
        row.append(term, description)
        return row
      }))
    }
    find('[data-result-service]').textContent = serviceNames(selected)
    rows('[data-lines]', [
      ...estimate.fees.map((fee): [string, string] => [fee.label, lineDescription(fee)]),
      ...(estimate.material ? [['Munkavégzési segédanyagok kezelése', formatFt(estimate.material)] as [string, string]] : []),
    ])
    rows('[data-subtotals]', [
      ['Nettó munkadíj', formatFt(estimate.work)], ['Nettó kiegészítők', formatFt(estimate.extras)],
      ...(needsRemoval(calculation?.amounts ?? {}) ? [['Nettó emeleti felár', formatFt(estimate.floor)] as [string, string]] : []),
      ['Nettó kiszállás', formatFt(estimate.travel)], ['Nettó összesen', formatFt(estimate.net)],
      [`ÁFA (${estimate.vatPercent}%)`, formatFt(estimate.vat)],
    ])
    find('[data-gross]').textContent = formatFt(estimate.gross)
  }

  for (const control of controls) {
    control.addEventListener('change', () => {
      const services = parseServices(controls.filter(item => item.checked).map(item => item.value))
      if (!services) return
      select(services)
      show(1, false)
      trackSelection()
    })
  }
  for (const treatment of treatmentControls) {
    treatment.enabled.addEventListener('change', () => { treatment.area.hidden = !treatment.enabled.checked })
  }
  find('[data-switch]').addEventListener('click', () => {
    const services = parseServices([...selected.filter(id => id !== 'hagyatek'), 'kiurites'])
    if (!services) return
    select(services)
    trackSelection()
  })
  floor.addEventListener('input', () => { find('[data-lift-label]').hidden = !(Number(floor.value) > 0) })
  back.addEventListener('click', () => {
    if (stage === 2) show(1)
    if (stage === 3) show(2)
    if (stage === 4) show(3)
  })
  next.addEventListener('click', () => {
    if (stage === 1 && selected.length) {
      if (!started) trackSelection()
      show(2)
    } else if (stage === 2) {
      if (!surface.amounts() || !furniture.amounts()) {
        announce('Adja meg a teljes mennyiséget és a szennyezettséget. Vegyes állapotnál a részösszegek egyezzenek a teljes mennyiséggel.')
        return
      }
      show(3)
    } else if (stage === 3) {
      if (zone() === 'outside') {
        announce('Ez a helyszín kívül esik a szolgáltatási területen. Kérjen visszahívást vagy egyeztessen telefonon.')
        return
      }
      const input = context(false)
      if (!input) {
        announce('Válasszon kiszállási területet, és ellenőrizze a mennyiségeket. Elszállításnál adja meg az emeletet és szükség esetén a liftet. Legalább egy munkatétel szükséges.')
        return
      }
      calculation = input
      result = estimatePrice(input)
      approved = undefined
      render(result)
      measure('calculator_completed')
      show(4)
    }
  })
  find('[data-request]').addEventListener('click', () => {
    if (!result || !selected.length) return
    approved = result
    find('[data-approved]').textContent = `${serviceNames(selected)} · Bruttó becsült végösszeg: ${formatFt(result.gross)}`
    show('request')
    measure('service_request_started')
  })
  find('[data-view-result]').addEventListener('click', () => show(4))
  find('[data-callback]').addEventListener('click', () => {
    dialog.showModal()
    measure('callback_request_started')
  })
  find('[data-close]').addEventListener('click', () => dialog.close())
  wireQuoteForm(find<HTMLFormElement>('form[data-kind="service"]'), () => ({ estimate: calculation, approved, step: 4 }), (updated, message) => {
    result = updated
    approved = undefined
    render(updated)
    show(4)
    announce(message)
  })
  wireQuoteForm(find<HTMLFormElement>('form[data-kind="callback"]'), () => ({
    estimate: context(true) ?? undefined, step: stage === 'request' ? 4 : stage,
    progress: {
      surface: surface.amounts() ? null : surface.total(),
      removal: furniture.amounts() ? null : furniture.total(),
    },
  }))
  select(selected)
  show(1, false)
  root.classList.add('is-interactive')
}
